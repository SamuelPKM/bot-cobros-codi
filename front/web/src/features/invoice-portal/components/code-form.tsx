import { input, label, primaryButton } from '@/features/landing/styles';

/**
 * Pide el código de la compra. Es un formulario GET normal: lleva a
 * /facturar?codigo=... y funciona sin JavaScript. Es la misma liga que recibe el cliente.
 */
export function CodeForm({ defaultValue = '' }: { defaultValue?: string }) {
  return (
    <form method="get" action="/facturar" className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
      <label className={label}>
        Código de facturación
        <input
          id="invoice-code"
          name="codigo"
          defaultValue={defaultValue}
          required
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={20}
          placeholder="ABCD-2345"
          className={`${input} font-tech text-lg uppercase tracking-[0.18em]`}
        />
      </label>
      <button type="submit" className={primaryButton}>
        Buscar mi compra
      </button>
    </form>
  );
}
