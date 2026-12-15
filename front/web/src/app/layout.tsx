import type { Metadata } from 'next';
import { DM_Mono, Hanken_Grotesk } from 'next/font/google';
import './globals.css';

// Las letras de Cóbrale en toda la web: Hanken Grotesk para todo y DM Mono para montos,
// claves y comandos (clases `font-brand` y `font-figures`, ver globals.css).
const text = Hanken_Grotesk({ subsets: ['latin'], weight: 'variable', variable: '--font-hanken' });
// La mono aparece en datos chicos y más abajo en la página: no se precarga.
const mono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-dmmono', preload: false });

export const metadata: Metadata = {
  title: 'Cóbrale',
  description: 'Cobra con CoDi: push al celular de tu cliente, QR y liga de pago.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // data-scroll-behavior: el scroll suave de la landing no se aplica al cambiar de página.
    // suppressHydrationWarning: la página de inicio pone atributos del kit de diseño en
    // <html> antes de pintar (ver features/landing/landing-page.tsx).
    <html lang="es-MX" data-scroll-behavior="smooth" suppressHydrationWarning className={`${text.variable} ${mono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-paper text-ink">{children}</body>
    </html>
  );
}
