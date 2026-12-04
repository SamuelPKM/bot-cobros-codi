import type { Metadata, Viewport } from 'next';
import { siteUrl } from '@/shared/config/site-url';

const title = 'Cóbrale: cobros CoDi para negocios en México';
const description =
  'Manda cobros CoDi al celular de tu cliente, con QR y liga de respaldo, propina y código de factura. Desde WhatsApp, la app o la web.';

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
 * La página de inicio y la de facturación. Cada una trae su envoltura con sus letras y el
 * tema: la de inicio en landing-page.tsx, la de facturación en facturar/layout.tsx.
 */
export default function MarketingLayout({ children }: LayoutProps<'/'>) {
  return children;
}
