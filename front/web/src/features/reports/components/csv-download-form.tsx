import { DownloadIcon } from '@/shared/ui/icons';
import { secondaryButton } from '@/shared/ui/styles';

const dateInput =
  'rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-sm text-zinc-900 shadow-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/30 focus:outline-none';

/**
 * Descargar los cobros en CSV (Excel). Formulario GET normal: el navegador
 * baja el archivo de /panel/cobros/csv. Sin fechas, los de hoy; hasta 93 días.
 */
export function CsvDownloadForm() {
  return (
    <form action="/panel/cobros/csv" method="get" className="flex flex-wrap items-end gap-3 text-sm">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-zinc-600">Desde</span>
        <input type="date" name="from" className={dateInput} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-zinc-600">Hasta</span>
        <input type="date" name="to" className={dateInput} />
      </label>
      <button type="submit" className={`${secondaryButton} gap-2`}>
        <DownloadIcon className="h-4 w-4" />
        Descargar CSV
      </button>
      <span className="w-full text-xs text-zinc-500">Sin fechas, se descargan los de hoy. Hasta 93 días.</span>
    </form>
  );
}
