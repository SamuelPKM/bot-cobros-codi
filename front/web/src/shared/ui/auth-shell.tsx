import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from './logo';
import { ThemeScript } from './theme-script';
import { ThemeToggle } from './theme-toggle';

interface AuthShellProps {
  /** Sin título, el contenido pone el suyo (p. ej. la invitación, que depende de la liga). */
  title?: string;
  subtitle?: ReactNode;
  children: ReactNode;
  /** Va debajo de la tarjeta del formulario (p. ej. el enlace a registro). */
  footer?: ReactNode;
}

/**
 * Pantalla de entrada, registro e invitación, con los colores y letras de la landing:
 * banda de marca oscura a la izquierda (solo en pantallas anchas) y el formulario en una
 * tarjeta a la derecha. Respeta el tema claro u oscuro que se eligió en la landing.
 */
export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div suppressHydrationWarning className="landing flex min-h-dvh flex-1 bg-paper font-brand text-ink">
      <ThemeScript />
      <BrandPanel />
      <div className="relative flex flex-1 flex-col px-5 py-5 sm:px-8">
        {/* Luz suave detrás de la tarjeta. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_28rem_at_70%_30%,var(--l-pine-soft),transparent_70%)]"
        />
        <header className="relative flex items-center justify-between lg:justify-end">
          <Link href="/" aria-label="Cóbrale, inicio" className="lg:hidden">
            <Logo size={34} />
          </Link>
          <ThemeToggle />
        </header>
        <main className="relative flex flex-1 flex-col items-center justify-center py-10">
          <div className="w-full max-w-md">
            <div className="rounded-[1.75rem] bg-card p-7 shadow-[0_30px_60px_-34px_rgb(15_36_29/0.35)] ring-1 ring-line sm:p-9">
              {title && (
                <div className="mb-7 flex flex-col gap-2">
                  <h1 className="text-[2rem] font-semibold leading-[1.05] tracking-[-0.04em] text-balance">{title}</h1>
                  {subtitle && <p className="text-[0.9375rem] text-muted text-pretty">{subtitle}</p>}
                </div>
              )}
              {children}
            </div>
            {footer && <div className="mt-6 text-center text-[0.9375rem] text-muted">{footer}</div>}
            <p className="mt-4 text-center text-sm text-muted">
              <Link href="/privacidad" className="underline-offset-4 hover:text-ink hover:underline">
                Aviso de privacidad
              </Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}

function BrandPanel() {
  return (
    <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-deep p-12 text-on-deep lg:flex xl:w-[55%] xl:p-16">
      {/* Fondo: luces de la marca y una retícula tenue, como la banda oscura de la landing. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 -left-24 size-[28rem] rounded-full bg-[#10b981]/25 blur-3xl" />
        <div className="absolute -right-32 bottom-0 size-[26rem] rounded-full bg-lime-dot/15 blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
      </div>

      <Link href="/" aria-label="Cóbrale, inicio" className="relative w-fit">
        <Logo size={38} tone="light" />
      </Link>

      <div className="relative flex items-center gap-10 xl:gap-14">
        <div className="flex max-w-md flex-col gap-6">
          <span className="flex w-fit items-center gap-2 rounded-full bg-on-deep/10 px-3.5 py-1.5 text-sm font-semibold ring-1 ring-on-deep/15">
            <span className="size-2 rounded-full bg-lime-dot" />
            Cobros CoDi para negocios en México
          </span>
          <h2 className="text-[clamp(2.5rem,3.6vw,3.75rem)] font-semibold leading-[0.98] tracking-[-0.05em] text-balance">
            Cobra con un mensaje. <span className="text-lime-dot">Te pagan desde su banco.</span>
          </h2>
          <p className="text-[1.0625rem] leading-relaxed text-on-deep-muted">
            Tu cliente acepta el cobro con un toque en la app de su banco y te avisamos al instante. Si no le
            llega, cobras con QR o liga.
          </p>
        </div>
        <PhoneIllustration />
      </div>

      <ul className="relative flex flex-wrap gap-x-6 gap-y-2 text-[0.9375rem] text-on-deep-muted">
        <Feature>Push al celular</Feature>
        <Feature>QR y liga de respaldo</Feature>
        <Feature>Tu equipo cobra sin ver tus cuentas</Feature>
      </ul>
    </aside>
  );
}

function Feature({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <svg viewBox="0 0 20 20" className="size-4 text-lime-dot" aria-hidden="true">
        <path
          d="M5 10.5l3 3 7-7"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {children}
    </li>
  );
}

/**
 * Un celular con la solicitud de cobro en la app del banco. Solo decorativo. La pantalla
 * es clara en los dos temas, como se ve en un celular de verdad.
 */
function PhoneIllustration() {
  return (
    <div aria-hidden="true" className="relative hidden shrink-0 select-none xl:block">
      <div className="motion-safe:animate-float relative w-60 rounded-[2.6rem] bg-[#0c1411] p-2.5 shadow-2xl shadow-black/40 ring-1 ring-white/10">
        <div className="absolute top-4 left-1/2 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
        <div className="flex h-[29rem] flex-col overflow-hidden rounded-[2.1rem] bg-gradient-to-b from-[#f1f5f3] to-white text-[#0f241d]">
          <div className="flex justify-between px-6 pt-3.5 text-[10px] font-semibold text-[#3b4b44]">
            <span>9:41</span>
            <span>5G</span>
          </div>
          <div className="mt-8 px-5 text-[11px] font-medium text-[#55675f]">Tu banco</div>
          <div className="px-5 text-lg font-semibold tracking-[-0.02em]">Solicitud de pago</div>

          <div className="mx-4 mt-4 rounded-2xl bg-white p-4 shadow-md ring-1 ring-[#e2e9e5]">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-[#eefad6] text-base">🌮</span>
              <div className="leading-tight">
                <div className="text-[13px] font-semibold whitespace-nowrap">Tacos La Esquina</div>
                <div className="text-[11px] text-[#55675f]">Cobro CoDi</div>
              </div>
            </div>
            <div className="mt-4 text-[11px] text-[#55675f]">Monto</div>
            <div className="font-figures text-3xl font-medium tracking-[-0.03em] tabular-nums">$185.00</div>
            <div className="mt-1 text-[11px] text-[#55675f]">2 órdenes al pastor</div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-center text-[12px] font-semibold">
              <span className="rounded-full bg-[#f1f5f3] py-2 text-[#55675f]">Rechazar</span>
              <span className="rounded-full bg-[#047857] py-2 text-white">Aceptar</span>
            </div>
          </div>

          <div className="mt-auto mb-5 px-5 text-center text-[10px] text-[#8a9a93]">Pago con CoDi</div>
        </div>
      </div>

      {/* Avisos flotantes alrededor del celular. */}
      <div className="motion-safe:animate-float-delayed absolute -top-4 -left-20 flex items-center gap-2 rounded-full bg-white/95 px-3.5 py-2 text-xs font-semibold text-[#0f241d] shadow-lg">
        <span className="size-2 rounded-full bg-lime-dot ring-2 ring-[#4d7c0f]/30" />
        Push enviado · 55 •••• 4821
      </div>
      <div className="motion-safe:animate-float-delayed absolute -right-14 bottom-24 flex items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 text-[#0f241d] shadow-xl">
        <span className="flex size-7 items-center justify-center rounded-full bg-[#e7f6ef] text-[#047857]">
          <svg viewBox="0 0 20 20" className="size-4">
            <path
              d="M5 10.5l3 3 7-7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span className="leading-tight">
          <span className="block text-xs font-semibold">Pagado</span>
          <span className="block font-figures text-[11px] text-[#55675f]">$185.00 · hace 3 s</span>
        </span>
      </div>
    </div>
  );
}
