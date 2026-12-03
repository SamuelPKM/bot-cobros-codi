import { eyebrow, h2, lede as ledeClass } from '../styles';

/** Encabezado de sección: etiqueta, título y, si hay, un párrafo. */
export function SectionHead({ label, title, lede }: { label: string; title: string; lede?: string }) {
  return (
    <div className="mb-10 grid gap-4 md:mb-12">
      <p className={eyebrow}>{label}</p>
      <h2 className={h2}>{title}</h2>
      {lede ? <p className={ledeClass}>{lede}</p> : null}
    </div>
  );
}
