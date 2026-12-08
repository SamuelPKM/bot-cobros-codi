import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SecretBox } from '../../../shared/security/secret-box';
import {
  ONLINE_STORE_BOX,
  ONLINE_STORE_CLIENT,
} from '../constants/online-store.constants';
import { OnlineStoreLink } from '../entities/online-store-link.entity';
import {
  LINK_CODE,
  OnlineStoreClient,
  OnlineStoreError,
  StoreQr,
} from './online-store-client';

export interface OnlineStoreStatus {
  /** false si el servidor no tiene configurado el backend del plugin. */
  available: boolean;
  linked: boolean;
  storeName: string | null;
  linkedAt: string | null;
}

export interface OnlineStoreQrs {
  storeName: string;
  /** false si la tienda revocó el código: hay que conectarla otra vez. */
  reachable: boolean;
  qrs: {
    id: string;
    orderId: string;
    amount: number;
    expiresAt: string;
    qrString: string;
  }[];
}

/**
 * Conecta la tienda en línea de un negocio (WooCommerce con el plugin CoDi) con
 * un código de solo lectura que genera la tienda. Con él, el panel muestra los
 * QR de la tienda que siguen vigentes, junto a los de Cóbrale.
 */
@Injectable()
export class OnlineStoreService {
  private readonly logger = new Logger(OnlineStoreService.name);

  constructor(
    @InjectRepository(OnlineStoreLink)
    private readonly links: Repository<OnlineStoreLink>,
    @Inject(ONLINE_STORE_BOX) private readonly box: SecretBox,
    @Inject(ONLINE_STORE_CLIENT)
    private readonly client: OnlineStoreClient | null,
  ) {}

  async status(businessId: number): Promise<OnlineStoreStatus> {
    const link = await this.links.findOneBy({ businessId });
    return {
      available: this.client !== null,
      linked: link !== null,
      storeName: link?.storeName ?? null,
      linkedAt: link?.linkedAt.toISOString() ?? null,
    };
  }

  /** Comprueba el código con la tienda y lo guarda cifrado (reemplaza la conexión anterior). */
  async link(businessId: number, rawCode: string): Promise<OnlineStoreStatus> {
    const client = this.requireClient();
    const code = rawCode.trim();
    if (!LINK_CODE.test(code))
      throw new BadRequestException(
        'Ese no parece un código de la tienda: empieza con lk_. Cópialo completo desde los ajustes de CoDi en WooCommerce.',
      );
    let store: { storeId: string; name: string };
    try {
      store = await client.store(code);
    } catch (error) {
      if (error instanceof OnlineStoreError && error.status === 401)
        throw new BadRequestException(
          'La tienda no reconoce ese código. Genera uno nuevo en WooCommerce y pégalo otra vez.',
        );
      throw new ServiceUnavailableException(
        'No pudimos conectar con la tienda en línea. Intenta de nuevo.',
      );
    }
    await this.links.save({
      businessId,
      storeId: store.storeId,
      storeName: store.name,
      tokenSealed: this.box.seal(code),
      linkedAt: new Date(),
    });
    this.logger.log(
      `negocio ${businessId}: tienda en línea ${store.storeId} conectada`,
    );
    return this.status(businessId);
  }

  async unlink(businessId: number): Promise<void> {
    await this.links.delete({ businessId });
  }

  async activeQrs(businessId: number): Promise<OnlineStoreQrs> {
    const client = this.requireClient();
    const link = await this.links
      .createQueryBuilder('link')
      .addSelect('link.tokenSealed')
      .where('link.business_id = :businessId', { businessId })
      .getOne();
    if (!link) throw new NotFoundException('No hay tienda en línea conectada');

    let qrs: StoreQr[];
    try {
      qrs = await client.activeQrs(this.box.open(link.tokenSealed));
    } catch (error) {
      if (error instanceof OnlineStoreError && error.status === 401)
        return { storeName: link.storeName, reachable: false, qrs: [] };
      throw new ServiceUnavailableException(
        'No pudimos consultar la tienda en línea. Intenta en un momento.',
      );
    }
    return {
      storeName: link.storeName,
      reachable: true,
      qrs: qrs.map((qr) => ({
        id: qr.id,
        orderId: qr.orderId,
        amount: Number(qr.amount),
        expiresAt: new Date(qr.expiresAt * 1000).toISOString(),
        qrString: qr.qrString,
      })),
    };
  }

  private requireClient(): OnlineStoreClient {
    if (!this.client)
      throw new ServiceUnavailableException(
        'La conexión con tiendas en línea no está disponible en este servidor',
      );
    return this.client;
  }
}
