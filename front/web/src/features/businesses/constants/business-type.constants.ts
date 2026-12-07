import { TIPS_ENABLED } from '@/shared/config/features';
/**
 * Giros que acepta la API. Solo dos: no se ofrece venta multinivel ni
 * "piramidal", que prohíben las reglas del hackatón (sección 7).
 */
export type BusinessType = 'abarrotes' | 'restaurante';

export const BUSINESS_TYPE_OPTIONS: { value: BusinessType; label: string; hint: string }[] = [
  { value: 'abarrotes', label: 'Abarrotes', hint: 'Tienda, miscelánea, minisúper.' },
  { value: 'restaurante', label: 'Restaurante', hint: TIPS_ENABLED ? 'Fonda, taquería, cafetería. Puedes cobrar propina.' : 'Fonda, taquería, cafetería.' },
];

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  abarrotes: 'Abarrotes',
  restaurante: 'Restaurante',
};

export const isBusinessType = (value: string): value is BusinessType =>
  value === 'abarrotes' || value === 'restaurante';

/** Solo los restaurantes cobran propina (la API también lo revisa), y solo si la web ya la ofrece. */
export const acceptsTips = (type: BusinessType): boolean => TIPS_ENABLED && type === 'restaurante';

/** Ejemplos para el formulario de cobro, según el giro. */
export const CHARGE_EXAMPLES: Record<BusinessType, { concept: string; amount: string }> = {
  abarrotes: { concept: 'Despensa', amount: '85.00' },
  restaurante: { concept: 'Mesa 4', amount: '320.00' },
};
