import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  /** A la derecha: el botón principal de la página. */
  actions?: ReactNode;
  /** Arriba del título: un enlace para regresar. */
  back?: ReactNode;
}

/** El título de cada página del panel, siempre igual. */
export function PageHeader({ title, description, actions, back }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-3">
      {back}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[clamp(1.75rem,3vw,2.25rem)] font-semibold leading-tight tracking-[-0.035em] text-ink">{title}</h1>
          {description && <p className="mt-1.5 max-w-2xl text-[0.9375rem] text-muted">{description}</p>}
        </div>
        {actions}
      </div>
    </header>
  );
}
