import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Public } from '../../auth/decorators/public.decorator';
import type { User } from '../../users/entities/user.entity';
import {
  PUBLIC_SUPPORT_LIMIT,
  SUPPORT_STATUSES,
  type SupportStatus,
} from '../constants/support.constants';
import {
  CreateSupportMessageDto,
  PublicSupportMessageDto,
  ReplySupportMessageDto,
} from '../dto/support.dto';
import {
  InboxSupportMessage,
  PublicSupportMessage,
  SupportService,
} from '../services/support.service';

/** Buzón de ayuda para cualquiera del panel (admin o vendedor). */
@Controller('support')
export class SupportController {
  constructor(private readonly support: SupportService) {}

  @Post()
  @HttpCode(201)
  async create(
    @CurrentUser() user: User,
    @Body() dto: CreateSupportMessageDto,
  ): Promise<{ message: PublicSupportMessage }> {
    return { message: await this.support.create(user, dto) };
  }

  /** Mis mensajes y sus respuestas; `staff` dice si además puede ver el buzón. */
  @Get('mine')
  async mine(
    @CurrentUser() user: User,
  ): Promise<{ messages: PublicSupportMessage[]; staff: boolean }> {
    return {
      messages: await this.support.mine(user),
      staff: this.support.isStaff(user),
    };
  }

  @Get('inbox')
  async inbox(
    @CurrentUser() user: User,
    @Query('status') status?: string,
  ): Promise<{ messages: InboxSupportMessage[] }> {
    const filter = SUPPORT_STATUSES.includes(status as SupportStatus)
      ? (status as SupportStatus)
      : undefined;
    return { messages: await this.support.inbox(user, filter) };
  }

  @Post(':id/reply')
  @HttpCode(204)
  async reply(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReplySupportMessageDto,
  ): Promise<void> {
    await this.support.reply(user, id, dto.reply);
  }

  @Post(':id/close')
  @HttpCode(204)
  async close(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<void> {
    await this.support.close(user, id);
  }
}

/** Sin sesión: la web pública y el asistente del plugin de WooCommerce. */
@Public()
@Controller('public/support')
export class PublicSupportController {
  constructor(private readonly support: SupportService) {}

  @Post()
  @HttpCode(201)
  @UseGuards(ThrottlerGuard)
  @Throttle(PUBLIC_SUPPORT_LIMIT)
  create(@Body() dto: PublicSupportMessageDto): Promise<{ ok: true }> {
    return this.support.createPublic(dto);
  }
}
