import { Bricolage_Grotesque, Instrument_Sans, JetBrains_Mono } from 'next/font/google';
import { MotionRoot } from '@/features/landing/components/motion-root';
import { ThemeScript } from '@/features/landing/components/theme-script';
import '@/features/landing/landing.css';

// Las mismas letras y colores que la página de facturación, con su tema claro u oscuro.
const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage' });
const text = Instrument_Sans({ subsets: ['latin'], variable: '--font-instrument' });
const tech = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', preload: false });

export default function PrivacidadLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      suppressHydrationWarning
      className={`landing ${display.variable} ${text.variable} ${tech.variable} flex-1 bg-paper font-text text-[1.0625rem] leading-relaxed text-ink`}
    >
      <ThemeScript />
      <MotionRoot>{children}</MotionRoot>
    </div>
  );
}
