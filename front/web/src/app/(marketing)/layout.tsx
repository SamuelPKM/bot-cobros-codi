import type { Metadata } from 'next';
import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono } from 'next/font/google';
import { siteUrl } from '@/shared/config/site-url';
import '@/features/landing/landing.css';

// Tipografías de la landing; el resto de la web sigue con Geist.
const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage' });
const text = Instrument_Sans({ subsets: ['latin'], variable: '--font-instrument' });
const tech = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains' });

const title = 'Cóbrale · Cobra con un mensaje. Te pagan desde su banco.';
const description =
  'Cobros CoDi por push al celular, QR y liga de pago. Propina y factura. Desde la app, la web y WhatsApp.';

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

export default function MarketingLayout({ children }: LayoutProps<'/'>) {
  return (
    <div
      className={`landing ${display.variable} ${text.variable} ${tech.variable} flex-1 bg-paper font-text text-[1.0625rem] leading-relaxed text-ink`}
    >
      {children}
    </div>
  );
}
