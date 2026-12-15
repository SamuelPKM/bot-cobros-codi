import type { ReactNode } from 'react';

interface CardProps {
  /** Título de la tarjeta; con `titleId` queda como encabezado de la sección. */
  title?: ReactNode;
  titleId?: string;
  /** Texto chico bajo el título. */
  subtitle?: ReactNode;
  /** Algo a la derecha del título: un enlace "Ver todos", un selector… */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Sin relleno interior (para tablas y listas de borde a borde). */
  flush?: boolean;
}

/** La caja de todo el panel: fondo de tarjeta, borde suave y el mismo espaciado. */
export function Card({ title, titleId, subtitle, action, children, className, flush }: CardProps) {
  const header = (title || action) && (
    <div className={`flex items-start justify-between gap-3 ${flush ? 'px-5 pt-5 pb-3' : 'mb-4'}`}>
      <div className="min-w-0">
        {title && (
          <h2 id={titleId} className="text-base font-semibold tracking-[-0.01em] text-ink">
            {title}
          </h2>
        )}
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
  return (
    <section
      aria-labelledby={titleId}
      className={`rounded-3xl bg-card ring-1 ring-line ${flush ? '' : 'p-5 sm:p-6'} ${className ?? ''}`}
    >
      {header}
      {children}
    </section>
  );
}
