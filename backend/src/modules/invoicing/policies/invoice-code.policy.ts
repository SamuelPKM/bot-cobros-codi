import { randomBytes } from 'node:crypto';

/** Crockford base32: dígitos y letras sin I, L, O, U (no se confunden al dictarlos). */
export const INVOICE_CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const INVOICE_CODE_LENGTH = 8;

/**
 * Código de facturación del cliente: 8 símbolos aleatorios. Como 256 es
 * múltiplo de 32, `byte % 32` no sesga ningún símbolo. `random` se inyecta
 * en pruebas.
 */
export function generateInvoiceCode(
  random: (size: number) => Uint8Array = randomBytes,
): string {
  const bytes = random(INVOICE_CODE_LENGTH);
  let code = '';
  for (let i = 0; i < INVOICE_CODE_LENGTH; i++)
    code += INVOICE_CODE_ALPHABET[bytes[i] % INVOICE_CODE_ALPHABET.length];
  return code;
}

/**
 * Lo que la persona captura -> código canónico. Mayúsculas, sin espacios,
 * guiones ni guiones bajos, y Crockford: O es 0, I y L son 1. null si no
 * tiene la forma de un código (8 símbolos del alfabeto).
 */
export function normalizeInvoiceCode(raw: string): string | null {
  const code = raw
    .toUpperCase()
    .replace(/[\s_-]+/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
  if (code.length !== INVOICE_CODE_LENGTH) return null;
  for (const symbol of code)
    if (!INVOICE_CODE_ALPHABET.includes(symbol)) return null;
  return code;
}
