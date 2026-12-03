'use server';

import { ApiError } from '@/shared/api/api-client';
import { apiRequest } from '@/shared/api/server-api';
import { UNEXPECTED_ERROR, type FormState } from '@/shared/forms/form-state.type';
import type { InvoiceField, IssuedInvoice } from '../interfaces/invoice-portal.interface';
import { INVOICE_FIELDS, isInvoiceField, parseInvoiceForm } from '../policies/invoice-form.policy';

export interface IssueInvoiceState extends FormState<InvoiceField> {
  /** La factura timbrada (o la que ya existía). */
  invoice?: IssuedInvoice;
  /** true si la compra ya tenía factura. */
  alreadyInvoiced?: boolean;
}

/**
 * Timbra la factura de una compra (público, sin sesión). El código se liga con
 * .bind() desde la página. Reintentar es seguro: cada compra se factura una sola vez.
 */
export async function issueInvoice(
  code: string,
  _previous: IssueInvoiceState,
  form: FormData,
): Promise<IssueInvoiceState> {
  const values = Object.fromEntries(
    INVOICE_FIELDS.map((name) => [name, String(form.get(name) ?? '').trim()]),
  ) as Record<InvoiceField, string>;

  const parsed = parseInvoiceForm(form);
  if (!parsed.ok) return { fieldErrors: parsed.fieldErrors, values };

  try {
    const { invoice } = await apiRequest<{ invoice: IssuedInvoice }>(
      `/public/invoicing/${encodeURIComponent(code)}`,
      { method: 'POST', body: parsed.data },
    );
    return { invoice };
  } catch (error) {
    if (!(error instanceof ApiError)) return { formError: UNEXPECTED_ERROR, values };
    const data = (error.data ?? {}) as { field?: unknown; invoice?: IssuedInvoice };
    if (error.status === 409 && data.invoice) return { invoice: data.invoice, alreadyInvoiced: true };
    if (error.status === 422 && isInvoiceField(data.field))
      return { fieldErrors: { [data.field]: error.message }, values };
    return { formError: error.message, values };
  }
}
