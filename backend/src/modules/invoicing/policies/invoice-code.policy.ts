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
