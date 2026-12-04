import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import './globals.css';

// Geist es la letra del panel; la landing usa las suyas. Sin precarga, la landing no la
// descarga (no la usa) y el panel la pide al pintar.
const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'], preload: false });

export const metadata: Metadata = {
  title: 'Cóbrale',
  description: 'Cobra con CoDi: push al celular de tu cliente, QR y liga de pago.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // data-scroll-behavior: el scroll suave de la landing no se aplica al cambiar de página.
    // suppressHydrationWarning: la página de inicio pone atributos del kit de diseño en
    // <html> antes de pintar (ver features/landing/landing-page.tsx).
    <html lang="es-MX" data-scroll-behavior="smooth" suppressHydrationWarning className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-white text-zinc-900">{children}</body>
    </html>
  );
}
