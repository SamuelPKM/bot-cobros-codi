/**
 * Columna `factura` del CSV: '' | 'cliente <UUID>' | 'global <UUID>' |
 * 'global pendiente'. `globalUuid` es '' cuando la global aún no se timbra.
 */
export function invoiceColumn(
  customerUuid: string | null,
  globalUuid: string | null,
): string {
  if (customerUuid) return `cliente ${customerUuid}`;
  if (globalUuid === null) return '';
  return globalUuid === '' ? 'global pendiente' : `global ${globalUuid}`;
}
