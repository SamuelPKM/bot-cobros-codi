/**
 * Giro del negocio. Solo dos por ahora. No se ofrece venta multinivel ni
 * "piramidal": las reglas del hackatón (sección 7, Anexo C.1 de los Términos
 * del API de pey) prohíben los esquemas piramidales y el multinivel no regulado.
 */
export const BUSINESS_TYPES = ['abarrotes', 'restaurante'] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];

export const BUSINESS_TYPE_MESSAGE = 'Elige el giro: abarrotes o restaurante';

/** Solo los restaurantes cobran propina. */
export const acceptsTips = (type: BusinessType): boolean =>
  type === 'restaurante';
