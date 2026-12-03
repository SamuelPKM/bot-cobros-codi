import type { MetadataRoute } from 'next';
import { siteUrl } from '@/shared/config/site-url';

/** Páginas públicas para los buscadores. El panel y las ligas de pago quedan fuera. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${siteUrl}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${siteUrl}/registro`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteUrl}/demo`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteUrl}/facturar`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${siteUrl}/privacidad`, changeFrequency: 'yearly', priority: 0.3 },
  ];
}
