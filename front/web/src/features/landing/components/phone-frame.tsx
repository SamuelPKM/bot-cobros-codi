import type { ReactNode } from 'react';

interface PhoneFrameProps {
  children: ReactNode;
  className?: string;
  /** Lo que muestra la pantalla, para lectores de pantalla. */
  label: string;
}

/**
 * Un celular de 390×844 (la medida de las capturas). La pantalla es un contenedor de
 * consulta: adentro, `cqw` mide el ancho de la pantalla, así que las capturas y lo que va
 * encima se acomodan igual en cualquier tamaño.
 */
export function PhoneFrame({ children, className = '', label }: PhoneFrameProps) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`relative rounded-[3.1rem] bg-[#16181a] p-[0.55rem] shadow-[0_0_0_1px_rgb(255_255_255/0.08)_inset,0_2px_0_1px_#2c3033,0_50px_90px_-40px_rgb(15_36_29/0.55),0_24px_40px_-30px_rgb(15_36_29/0.4)] ${className}`}
    >
      <div className="relative aspect-[390/844] overflow-hidden rounded-[2.6rem] bg-white [container-type:inline-size]">
        {children}
      </div>
      {/* botones laterales */}
      <span aria-hidden="true" className="absolute -left-[3px] top-[22%] h-12 w-[3px] rounded-l bg-[#2c3033]" />
      <span aria-hidden="true" className="absolute -right-[3px] top-[28%] h-20 w-[3px] rounded-r bg-[#2c3033]" />
    </div>
  );
}
