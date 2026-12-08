import { Body, Controller, Delete, Get, HttpCode, Put } from '@nestjs/common';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Roles } from '../../auth/decorators/roles.decorator';
import type { User } from '../../users/entities/user.entity';
import { LinkOnlineStoreDto } from '../dto/link-online-store.dto';
import {
  OnlineStoreQrs,
  OnlineStoreService,
  OnlineStoreStatus,
} from '../services/online-store.service';

/** La tienda en línea del negocio (solo el admin la conecta y ve sus QR). */
@Roles('admin')
@Controller('online-store')
export class OnlineStoreController {
  constructor(private readonly onlineStore: OnlineStoreService) {}

  @Get()
  async status(
    @CurrentUser() admin: User,
  ): Promise<{ onlineStore: OnlineStoreStatus }> {
    return { onlineStore: await this.onlineStore.status(admin.businessId) };
  }

  @Put()
  async link(
    @CurrentUser() admin: User,
    @Body() dto: LinkOnlineStoreDto,
  ): Promise<{ onlineStore: OnlineStoreStatus }> {
    return {
      onlineStore: await this.onlineStore.link(admin.businessId, dto.code),
    };
  }

  @Delete()
  @HttpCode(204)
  async unlink(@CurrentUser() admin: User): Promise<void> {
    await this.onlineStore.unlink(admin.businessId);
  }

  /** QR de la tienda que todavía se pueden pagar. */
  @Get('qr-vigentes')
  async activeQrs(@CurrentUser() admin: User): Promise<OnlineStoreQrs> {
    return this.onlineStore.activeQrs(admin.businessId);
  }
}
