/** RFC del SAT: 3 letras (moral) o 4 (física), fecha AAMMDD válida y homoclave de 3. */
export const TAX_ID_PATTERN =
  /^[A-ZÑ&]{3,4}[0-9]{2}(0[1-9]|1[0-2])(0[1-9]|[12][0-9]|3[01])[A-Z0-9]{3}$/;

/** Catálogo c_RegimenFiscal del SAT (CFDI 4.0). */
export const TAX_SYSTEMS = [
  '601',
  '603',
  '605',
  '606',
  '607',
  '608',
  '609',
  '610',
  '611',
  '612',
  '614',
  '615',
  '616',
  '620',
  '621',
  '622',
  '623',
  '624',
  '625',
  '626',
  '628',
  '629',
  '630',
] as const;

export function isTaxId(value: unknown): boolean {
  return typeof value === 'string' && TAX_ID_PATTERN.test(value);
}

export function isTaxSystem(value: unknown): boolean {
  return (
    typeof value === 'string' &&
    (TAX_SYSTEMS as readonly string[]).includes(value)
  );
}

export function isZip(value: unknown): boolean {
  return typeof value === 'string' && /^\d{5}$/.test(value);
}
