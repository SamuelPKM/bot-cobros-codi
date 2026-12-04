import Image from 'next/image';

/** Las capturas reales de public/landing (ver docs/landing/capturas/README.md). Datos de ejemplo. */
export const shots = {
  appNuevoCobro: { src: '/landing/app-nuevo-cobro.png', width: 1170, height: 2532 },
  appCobroQr: { src: '/landing/app-cobro-qr.png', width: 1170, height: 2532 },
  appCobroPagado: { src: '/landing/app-cobro-pagado.png', width: 1170, height: 2532 },
  appCobros: { src: '/landing/app-cobros.png', width: 1170, height: 2532 },
  appInicio: { src: '/landing/app-inicio.png', width: 1170, height: 2532 },
  whatsappResumen: { src: '/landing/whatsapp-resumen.png', width: 1170, height: 2532 },
  panelInicio: { src: '/landing/panel-inicio.png', width: 2880, height: 1800 },
  panelEquipo: { src: '/landing/panel-equipo.png', width: 2880, height: 1800 },
} as const;

export type ShotSource = (typeof shots)[keyof typeof shots];

interface ShotProps {
  shot: ShotSource;
  sizes: string;
  /** Un recorte en pixeles de la captura; sin él, la captura entera. */
  crop?: { x: number; y: number; width: number; height: number };
  className?: string;
  priority?: boolean;
}

/**
 * Una captura, entera o recortada. El recorte usa `cqw` (el ancho del recuadro), así que
 * escala con el diseño sin cálculos en el navegador. Es decorativa (alt vacío): quien la
 * contiene describe lo que muestra.
 */
export function Shot({ shot, sizes, crop, className = '', priority = false }: ShotProps) {
  const c = crop ?? { x: 0, y: 0, width: shot.width, height: shot.height };
  const scale = 100 / c.width; // cqw por pixel de la captura
  return (
    <div
      className={`relative w-full overflow-hidden [container-type:inline-size] ${className}`}
      style={{ aspectRatio: `${c.width} / ${c.height}` }}
    >
      <Image
        src={shot.src}
        width={shot.width}
        height={shot.height}
        sizes={sizes}
        priority={priority}
        alt=""
        draggable={false}
        className="absolute max-w-none select-none"
        style={{
          width: `${shot.width * scale}cqw`,
          height: 'auto',
          left: `${-c.x * scale}cqw`,
          top: `${-c.y * scale}cqw`,
        }}
      />
    </div>
  );
}

/** La barra de estado del teléfono, para las capturas de la app que no la traen. */
export function StatusBar({ time = '7:12' }: { time?: string }) {
  return (
    <div aria-hidden="true" className="flex h-[12cqw] items-end justify-between bg-white px-[7.5cqw] pb-[1.6cqw] text-[3.9cqw] font-semibold text-[#16181a]">
      <span className="font-brand">{time}</span>
      <span className="flex items-center gap-[1.3cqw]">
        <span className="h-[2.7cqw] w-[4.6cqw] rounded-[0.8cqw] bg-[#16181a]" />
        <span className="h-[2.7cqw] w-[3.6cqw] rounded-[0.8cqw] bg-[#16181a]" />
        <span className="h-[2.7cqw] w-[6.2cqw] rounded-[0.9cqw] bg-[#16181a]" />
      </span>
    </div>
  );
}

/** Una pantalla de la app en el celular: barra de estado y la captura debajo, desde arriba. */
export function AppScreen({ shot, sizes, priority }: { shot: ShotSource; sizes: string; priority?: boolean }) {
  return (
    <div className="absolute inset-0 flex flex-col bg-[#fafafa]">
      <StatusBar />
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <Shot shot={shot} sizes={sizes} priority={priority} />
      </div>
    </div>
  );
}
