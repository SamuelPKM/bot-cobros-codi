import { h2, lede as ledeClass } from '../styles';

/** Encabezado de sección: título y, si hay, un párrafo. */
export function SectionHead({ title, lede, className = '' }: { title: string; lede?: string; className?: string }) {
  return (
    <div className={`mb-10 grid gap-4 md:mb-14 ${className}`}>
      <h2 className={h2}>{title}</h2>
      {lede ? <p className={ledeClass}>{lede}</p> : null}
    </div>
  );
}
