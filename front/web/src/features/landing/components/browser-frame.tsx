import type { ReactNode } from 'react';

interface BrowserFrameProps {
  children: ReactNode;
  /** La dirección que se ve en la barra (sin https://). */
  url: string;
  /** Lo que muestra, para lectores de pantalla. */
  label: string;
  className?: string;
}

/** Una ventana de navegador sobria para el panel web: tres puntos, la dirección y la página. */
export function BrowserFrame({ children, url, label, className = '' }: BrowserFrameProps) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`overflow-hidden rounded-[14px] bg-white shadow-[0_0_0_1px_rgb(15_36_29/0.1),0_40px_80px_-40px_rgb(15_36_29/0.5),0_18px_36px_-24px_rgb(15_36_29/0.3)] ${className}`}
    >
      <div aria-hidden="true" className="flex items-center gap-3 border-b border-black/[0.07] bg-[#f6f7f6] px-4 py-2.5">
        <span className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-[#e5e7e6]" />
          <span className="size-2.5 rounded-full bg-[#e5e7e6]" />
          <span className="size-2.5 rounded-full bg-[#e5e7e6]" />
        </span>
        <span className="mx-auto w-full max-w-[22rem] truncate rounded-md bg-white px-3 py-1 text-center text-[0.75rem] text-[#5d6268] shadow-[0_0_0_1px_rgb(0_0_0/0.05)]">
          {url}
        </span>
        <span className="w-[2.75rem]" />
      </div>
      {children}
    </div>
  );
}
