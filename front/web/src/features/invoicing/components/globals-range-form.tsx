import Form from 'next/form';
import { secondaryButton } from '@/shared/ui/styles';

/**
 * Filtro de la lista: deja el rango en la URL (hasta 93 días). Con <Form> de Next
 * navega sin recargar la página y, con replace, sin apilar historial.
 */
export function GlobalsRangeForm({ from, to }: { from: string; to: string }) {
  return (
    <Form action="/panel/facturas" replace scroll={false} className="flex flex-wrap items-end gap-3 text-sm">
      <label className="flex flex-col gap-1">
        <span className="font-medium text-zinc-800">Desde</span>
        <input type="date" name="from" defaultValue={from} className="rounded-md border border-zinc-300 px-2 py-1.5" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="font-medium text-zinc-800">Hasta</span>
        <input type="date" name="to" defaultValue={to} className="rounded-md border border-zinc-300 px-2 py-1.5" />
      </label>
      <button type="submit" className={secondaryButton}>
        Ver
      </button>
      <span className="text-zinc-600">Hasta 93 días.</span>
    </Form>
  );
}
