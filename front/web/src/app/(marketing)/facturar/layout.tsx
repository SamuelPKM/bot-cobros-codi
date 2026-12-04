import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono } from 'next/font/google';
import { ThemeScript } from '@/features/landing/components/theme-script';
import '@/features/landing/landing.css';

// Tipografías de la página de facturación (las de la landing anterior); el resto de la
// web sigue con Geist y la página de inicio carga las suyas (ver landing-page.tsx).
const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage' });
const text = Instrument_Sans({ subsets: ['latin'], variable: '--font-instrument' });
// La mono solo aparece en datos chicos (montos, claves): no se precarga.
const tech = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', preload: false });

export default function FacturarLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      suppressHydrationWarning
      className={`landing ${display.variable} ${text.variable} ${tech.variable} flex-1 bg-paper font-text text-[1.0625rem] leading-relaxed text-ink`}
    >
      <ThemeScript />
      {children}
    </div>
  );
}
