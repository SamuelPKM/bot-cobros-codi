import type { MetadataRoute } from 'next';
import { siteUrl } from '@/shared/config/site-url';

/** Los buscadores pueden ver las páginas públicas; el panel, las invitaciones y los pagos no. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // /facturar/ (con diagonal) son las descargas de facturas; /facturar sí se indexa.
      disallow: ['/panel', '/invitacion', '/pago', '/api', '/facturar/'],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
