import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  PayloadTooLargeException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { SecretBox } from '../../../shared/security/secret-box';
import { Business } from '../../businesses/entities/business.entity';
import {
  INVOICING_SECRET_BOX,
  LEGAL_REQUIRED,
  MAX_CERTIFICATE_FILE_BYTES,
} from '../constants/invoicing.constants';
import { BusinessInvoicing } from '../entities/business-invoicing.entity';
import type { FacturapiApi } from '../interfaces/facturapi-api.interface';
import type {
  PublicInvoicing,
  UpdateLegalInput,
  UploadedBuffer,
} from '../interfaces/invoicing.interfaces';
import { FacturapiPlatform } from './facturapi-platform.service';
import { InvoicingSettingsService } from './invoicing-settings.service';

/** Un archivo DER (.cer y .key del SAT) empieza con un SEQUENCE ASN.1 (0x30). */
const DER_SEQUENCE = 0x30;
const MIN_CERTIFICATE_FILE_BYTES = 16;

/**
 * La organización de Facturapi de cada negocio: la crea la primera vez que el
 * negocio guarda sus datos fiscales y le sube el CSD. El negocio nunca crea
 * cuenta en Facturapi; todo va con la User Key de Cóbrale.
 */
@Injectable()
export class InvoicingOrganizationService {
  private readonly logger = new Logger(InvoicingOrganizationService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly platform: FacturapiPlatform,
    private readonly settings: InvoicingSettingsService,
    @Inject(INVOICING_SECRET_BOX) private readonly box: SecretBox,
  ) {}

  /**
   * Guarda los datos fiscales. Si el negocio no tiene organización la crea
   * (una sola vez, aunque lleguen dos llamadas a la vez: la fila se bloquea) y
   * guarda cifrada la llave de la organización del modo vigente.
   */
  async saveLegal(
    businessId: number,
    input: UpdateLegalInput,
  ): Promise<PublicInvoicing> {
    const api = this.platform.client();
    const mode = this.platform.mode;
    const business = await this.dataSource
      .getRepository(Business)
      .findOneByOrFail({ id: businessId });
    // La fila debe existir para poder bloquearla.
    await this.dataSource.query(
      `INSERT INTO business_invoicing (business_id) VALUES ($1) ON CONFLICT (business_id) DO NOTHING`,
      [businessId],
    );

    let failure: unknown;
    const organizationId = await this.dataSource.transaction(async (m) => {
      const row = await m
        .getRepository(BusinessInvoicing)
        .createQueryBuilder('inv')
        .addSelect('inv.orgKeySealed')
        .setLock('pessimistic_write')
        .where('inv.business_id = :businessId', { businessId })
        .getOneOrFail();
      let id = row.organizationId;
      try {
        if (!id) {
          // Un POST a Facturapi nunca se reintenta: si falla, no se guarda nada.
          id = (await api.createOrganization(business.name)).id;
          await m.update(
            BusinessInvoicing,
            { businessId },
            { organizationId: id },
          );
        }
        if (!row.orgKeySealed || row.orgKeyMode !== mode) {
          const key =
            mode === 'test'
              ? await api.getTestApiKey(id)
              : await api.createLiveApiKey(id);
          await m.update(
            BusinessInvoicing,
            { businessId },
            { orgKeySealed: this.box.seal(key), orgKeyMode: mode },
          );
        }
      } catch (error) {
        // Se confirma lo ya hecho (p. ej. la organización creada) y se avisa después.
        failure = error;
      }
      return id;
    });
    if (failure) throw this.platform.toHttp(failure);

    await this.platform.run(() =>
      api.updateLegal(organizationId!, {
        name: business.name,
        legalName: input.legalName,
        taxSystem: input.taxSystem,
        zip: input.zip,
      }),
    );
    await this.dataSource.getRepository(BusinessInvoicing).update(
      { businessId },
      {
        legalName: input.legalName,
        taxId: input.taxId,
        taxSystem: input.taxSystem,
        zip: input.zip,
      },
    );
    return this.settings.get(businessId);
  }

  /**
   * Reenvía el CSD a Facturapi. Los archivos y la contraseña solo viven en
   * memoria durante esta llamada (se borran al terminar): no se guardan en
   * disco, en la base ni en logs. Solo queda cuándo se subió y su vigencia.
   */
  async uploadCertificate(
    businessId: number,
    files: { cer?: UploadedBuffer; key?: UploadedBuffer },
    password: string,
  ): Promise<{ invoicing: PublicInvoicing; notice?: string }> {
    try {
      const api = this.platform.client();
      const cer = this.checkFile(files.cer, '.cer', 'certificado (.cer)');
      const key = this.checkFile(files.key, '.key', 'llave privada (.key)');

      const row = await this.dataSource
        .getRepository(BusinessInvoicing)
        .findOneBy({ businessId });
      if (!row?.organizationId) throw new ConflictException(LEGAL_REQUIRED);

      const org = await this.platform.run(() =>
        api.uploadCertificate(row.organizationId!, { cer, key, password }),
      );
      await this.dataSource.getRepository(BusinessInvoicing).update(
        { businessId },
        {
          certificateUploadedAt: new Date(),
          certificateExpiresAt: org.certificate.expiresAt
            ? new Date(org.certificate.expiresAt)
            : null,
        },
      );
      const notice = await this.adoptCertificateTaxId(
        api,
        businessId,
        row.organizationId,
        row.taxId,
      );
      const invoicing = await this.settings.get(businessId);
      return notice ? { invoicing, notice } : { invoicing };
    } finally {
      files.cer?.buffer.fill(0);
      files.key?.buffer.fill(0);
    }
  }

  /**
   * El RFC que Facturapi leyó del CSD es el que va a timbrar: si difiere del
   * capturado, se guarda ese y se avisa. Si la consulta falla, se deja el
   * capturado (la subida ya salió bien).
   */
  private async adoptCertificateTaxId(
    api: FacturapiApi,
    businessId: number,
    organizationId: string,
    captured: string | null,
  ): Promise<string | undefined> {
    try {
      const org = await api.getOrganization(organizationId);
      const taxId = org.legal.taxId;
      if (!taxId || taxId === captured) return undefined;
      await this.dataSource
        .getRepository(BusinessInvoicing)
        .update({ businessId }, { taxId });
      return `Tomamos el RFC de tu certificado: ${taxId}.`;
    } catch (error) {
      this.logger.warn(
        `negocio ${businessId}: no se pudo leer el RFC del certificado: ${(error as Error).message}`,
      );
      return undefined;
    }
  }

  private checkFile(
    file: UploadedBuffer | undefined,
    extension: string,
    label: string,
  ): Buffer {
    if (!file || file.buffer.length === 0)
      throw new BadRequestException(`Sube el archivo de ${label}`);
    if (file.buffer.length > MAX_CERTIFICATE_FILE_BYTES)
      throw new PayloadTooLargeException(
        'Los archivos del certificado deben pesar máximo 50 KB',
      );
    if (!file.originalname.toLowerCase().endsWith(extension))
      throw new BadRequestException(
        `El archivo de ${label} debe terminar en ${extension}`,
      );
    if (
      file.buffer.length < MIN_CERTIFICATE_FILE_BYTES ||
      file.buffer[0] !== DER_SEQUENCE
    )
      throw new BadRequestException(
        `El archivo de ${label} no parece ser el que entrega el SAT`,
      );
    return file.buffer;
  }
}
