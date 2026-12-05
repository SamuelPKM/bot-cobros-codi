import 'server-only';
import { authedRequest } from '@/features/auth/services/authed-api.service';
import type { BusinessType } from '../constants/business-type.constants';
import type { PublicBusiness } from '../interfaces/public-business.interface';

/** El negocio del admin que tiene la sesión. */
export async function getMyBusiness(): Promise<PublicBusiness> {
  const { business } = await authedRequest<{ business: PublicBusiness }>('/businesses/me');
  return business;
}

/** Lo que todo el equipo puede saber del negocio (GET /businesses/me/profile). */
export interface BusinessProfile {
  name: string;
  businessType: BusinessType;
  logoVersion: string | null;
}

export async function getBusinessProfile(): Promise<BusinessProfile> {
  const { business } = await authedRequest<{ business: BusinessProfile }>('/businesses/me/profile');
  return business;
}
