import { centsToPesos } from '../../../shared/money/money';

export interface InvoiceMessageInput {
  businessName: string;
  /** Subtotal sin propina. */
  subtotalCents: number;
  url: string;
  code: string;
}

/** "$1,234.56". */
export const formatMoney = (cents: number): string =>
  `$${centsToPesos(cents).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

/** Liga del portal externo de facturación con el código ya puesto. */
export const invoicePortalUrl = (template: string, code: string): string =>
  template.replaceAll('{code}', encodeURIComponent(code));

/** Texto único para WhatsApp (respaldo wa.me) y base del correo. */
export const invoiceMessage = ({
  businessName,
  subtotalCents,
  url,
  code,
}: InvoiceMessageInput): string =>
  `${businessName}: recibimos tu pago de ${formatMoney(subtotalCents)}. ¿Necesitas factura? Entra a ${url} con tu código ${code}.`;

/** WhatsApp del empleado con el mensaje listo (celular de 10 dígitos). */
export const whatsappFallbackUrl = (phone: string, message: string): string =>
  `https://wa.me/52${phone}?text=${encodeURIComponent(message)}`;

export const invoiceEmailSubject = (businessName: string): string =>
  `Tu código para facturar tu compra en ${businessName}`;

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);

/** Correo: texto plano y HTML sencillo (sin imágenes externas), mismo contenido. */
export function invoiceEmail(input: InvoiceMessageInput): {
  text: string;
  html: string;
} {
  const money = formatMoney(input.subtotalCents);
  const text = [
    `${input.businessName}: recibimos tu pago de ${money}.`,
    '',
    '¿Necesitas factura? Entra a:',
    input.url,
    '',
    `Tu código: ${input.code}`,
  ].join('\n');

  const business = escapeHtml(input.businessName);
  const url = escapeHtml(input.url);
  const html = `<!doctype html>
<html lang="es-MX">
<body style="font-family:Arial,Helvetica,sans-serif;color:#222;">
<p>${business}: recibimos tu pago de ${escapeHtml(money)}.</p>
<p>¿Necesitas factura? Entra a <a href="${url}">${url}</a> con tu código:</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:4px;">${escapeHtml(input.code)}</p>
</body>
</html>`;
  return { text, html };
}
