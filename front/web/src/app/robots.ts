import type { MetadataRoute } from 'next';
import { siteUrl } from '@/shared/config/site-url';

/** Los buscadores pueden ver las páginas públicas; el panel, las invitaciones y los pagos no. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/panel', '/invitacion', '/pago', '/api'],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
