import { MotionRoot } from '@/features/landing/components/motion-root';
import { ThemeScript } from '@/shared/ui/theme-script';
import '@/features/landing/landing.css';

// Los mismos colores y letras que la landing (globals.css), con su tema claro u oscuro.
export default function PrivacidadLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      suppressHydrationWarning
      className="landing flex-1 bg-paper font-brand text-[1.0625rem] leading-relaxed text-ink"
    >
      <ThemeScript />
      <MotionRoot>{children}</MotionRoot>
    </div>
  );
}
