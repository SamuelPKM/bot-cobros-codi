import type { Metadata, Viewport } from 'next';
import { siteUrl } from '@/shared/config/site-url';

const title = 'Cóbrale: cobros CoDi para negocios en México';
const description =
  'Manda cobros CoDi al celular de tu cliente, con QR y liga de respaldo y código de factura. Desde WhatsApp, la app o la web.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'es_MX',
    siteName: 'Cóbrale',
    url: '/',
    title,
    description,
  },
  twitter: { card: 'summary_large_image', title, description },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  // la página va en claro aunque el sistema esté en oscuro
  themeColor: '#fcfdfc',
};

/**
 * La página de inicio, la de facturación y la de ayuda. Las letras son las de toda la web
 * (app/layout.tsx); el tema lo pone cada envoltura: landing-page.tsx, facturar/layout.tsx
 * y, en ayuda, BrandPage (shared/ui/brand-page.tsx).
 */
export default function MarketingLayout({ children }: LayoutProps<'/'>) {
  return children;
}
