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
  // El kit de diseño de la página de inicio lee el tipo de página de estas metas.
  other: { 'page-type': 'software', 'site-kind': 'software' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbfcfb' },
    { media: '(prefers-color-scheme: dark)', color: '#0b1612' },
  ],
};

/**
 * La página de inicio y la de facturación. Cada una trae su propio estilo: la de inicio
 * el kit de public/assets (landing-page.tsx), la de facturación facturar/layout.tsx.
 */
export default function MarketingLayout({ children }: LayoutProps<'/'>) {
  return children;
}
