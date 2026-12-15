import { fieldHint, input, label, primaryButton } from '@/features/landing/styles';

/**
 * Pide el código de la compra. Es un formulario GET normal: lleva a
 * /facturar?codigo=... y funciona sin JavaScript. Es la misma liga que recibe el cliente.
 */
export function CodeForm({ defaultValue = '' }: { defaultValue?: string }) {
  return (
    <form
      method="get"
      action="/facturar"
      className="grid gap-4 rounded-2xl bg-card p-5 shadow-[0_0_0_1px_rgb(4_120_87/0.22),0_30px_60px_-36px_rgb(4_120_87/0.6)] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end md:p-6"
    >
      <label className={`${label} sm:col-span-2`}>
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
          aria-describedby="invoice-code-hint"
          className={`${input} mt-1 py-4 font-figures text-xl uppercase tracking-[0.22em] focus:ring-4 focus:ring-pine/15`}
        />
      </label>
      <p id="invoice-code-hint" className={`${fieldHint} -mt-2 sm:col-span-2`}>
        Viene en el comprobante o en el mensaje que te mandó el negocio.
      </p>
      <button type="submit" className={`${primaryButton} sm:col-span-2 sm:justify-self-start`}>
        Buscar mi compra
      </button>
    </form>
  );
}
