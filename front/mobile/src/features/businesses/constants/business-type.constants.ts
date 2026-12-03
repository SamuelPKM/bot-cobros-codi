/**
 * Giros que acepta la API. Solo dos: no se ofrece venta multinivel ni
 * "piramidal", que prohíben las reglas del hackatón (sección 7).
 */
export type BusinessType = 'abarrotes' | 'restaurante';

/** Solo los restaurantes cobran propina (la API también lo revisa). */
export const acceptsTips = (type: BusinessType): boolean => type === 'restaurante';

/** Ejemplo de concepto para el formulario de cobro, según el giro. */
export const CONCEPT_EXAMPLES: Record<BusinessType, string> = {
  abarrotes: 'Despensa',
  restaurante: 'Mesa 4',
};
