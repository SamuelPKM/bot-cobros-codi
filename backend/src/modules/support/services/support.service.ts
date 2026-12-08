import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { User } from '../../users/entities/user.entity';
import type { SupportStatus } from '../constants/support.constants';
import type {
  CreateSupportMessageDto,
  PublicSupportMessageDto,
} from '../dto/support.dto';
import { SupportMessage } from '../entities/support-message.entity';

export const SUPPORT_TEAM = Symbol('SUPPORT_TEAM');

/** Lo que ve quien escribió: su mensaje y la respuesta. */
export interface PublicSupportMessage {
  id: number;
  topic: string;
  body: string;
  status: SupportStatus;
  reply: string | null;
  repliedAt: string | null;
  createdAt: string;
}

/** Lo que ve el equipo de soporte: además, quién escribió y desde dónde. */
export interface InboxSupportMessage extends PublicSupportMessage {
  source: string;
  name: string;
  contactEmail: string | null;
  businessId: number | null;
  page: string | null;
}

const toPublic = (m: SupportMessage): PublicSupportMessage => ({
  id: m.id,
  topic: m.topic,
  body: m.body,
  status: m.status,
  reply: m.reply,
  repliedAt: m.repliedAt?.toISOString() ?? null,
  createdAt: m.createdAt.toISOString(),
});

/**
 * Buzón de ayuda. Lo que el asistente no resolvió llega aquí; el equipo de
 * soporte (usuarios en SUPPORT_TEAM) lo contesta dentro de Cóbrale y quien
 * escribió ve la respuesta en su pantalla de Ayuda.
 */
@Injectable()
export class SupportService {
  private readonly logger = new Logger(SupportService.name);

  constructor(
    @InjectRepository(SupportMessage)
    private readonly messages: Repository<SupportMessage>,
    @Inject(SUPPORT_TEAM) private readonly team: ReadonlySet<string>,
  ) {}

  isStaff(user: User): boolean {
    return this.team.has(user.username.toLowerCase());
  }

  async create(
    user: User,
    dto: CreateSupportMessageDto,
  ): Promise<PublicSupportMessage> {
    const saved = await this.messages.save(
      this.messages.create({
        businessId: user.businessId,
        userId: user.id,
        source: 'panel',
        name: user.name,
        contactEmail: null,
        topic: dto.topic,
        body: dto.message.trim(),
        page: dto.page ?? null,
      }),
    );
    this.logger.log(
      `buzón: mensaje ${saved.id} (${saved.topic}) del negocio ${user.businessId}`,
    );
    return toPublic(saved);
  }

  /** Sin sesión. Si cayó en la trampa para bots, se responde igual pero no se guarda. */
  async createPublic(dto: PublicSupportMessageDto): Promise<{ ok: true }> {
    if (dto.website?.trim()) return { ok: true };
    const saved = await this.messages.save(
      this.messages.create({
        businessId: null,
        userId: null,
        source: dto.source,
        name: dto.name.trim(),
        contactEmail: dto.email.trim().toLowerCase(),
        topic: dto.topic,
        body: dto.message.trim(),
        page: dto.page ?? null,
      }),
    );
    this.logger.log(
      `buzón: mensaje público ${saved.id} (${saved.source}, ${saved.topic})`,
    );
    return { ok: true };
  }

  async mine(user: User): Promise<PublicSupportMessage[]> {
    const found = await this.messages.find({
      where: { userId: user.id },
      order: { createdAt: 'DESC' },
      take: 20,
    });
    return found.map(toPublic);
  }

  async inbox(
    staff: User,
    status?: SupportStatus,
  ): Promise<InboxSupportMessage[]> {
    this.assertStaff(staff);
    const found = await this.messages.find({
      where: status ? { status } : {},
      order: { createdAt: 'DESC' },
      take: 100,
    });
    return found.map((m) => ({
      ...toPublic(m),
      source: m.source,
      name: m.name,
      contactEmail: m.contactEmail,
      businessId: m.businessId,
      page: m.page,
    }));
  }

  async reply(staff: User, id: number, reply: string): Promise<void> {
    this.assertStaff(staff);
    const message = await this.messages.findOneBy({ id });
    if (!message) throw new NotFoundException('No existe ese mensaje');
    await this.messages.update(id, {
      reply: reply.trim(),
      status: 'respondido',
      repliedBy: staff.id,
      repliedAt: new Date(),
    });
  }

  async close(staff: User, id: number): Promise<void> {
    this.assertStaff(staff);
    const result = await this.messages.update(id, { status: 'cerrado' });
    if (!result.affected) throw new NotFoundException('No existe ese mensaje');
  }

  private assertStaff(user: User): void {
    if (!this.isStaff(user))
      throw new ForbiddenException('Solo el equipo de soporte ve el buzón');
  }
}
