import type { DemoSender } from '../types/demo.types';

/** Lo que la página de la demo muestra antes de empezar. */
export interface DemoInfo {
  businessName: string;
  /** Tope por cobro, en pesos. */
  maxAmount: number;
  chargesPerHour: number;
}

/** Push simulado de la demo: nada se manda a pey ni al celular. */
export interface SimulatedPush {
  businessName: string;
  /** En pesos. */
  amount: number;
  concept: string | null;
  /** Solo los últimos 4 dígitos: "55 •••• 5678". */
  phoneMasked: string;
}

export interface DemoMessageView {
  id: number;
  sender: DemoSender;
  text: string;
  /** Contenido del QR CoDi, tal cual lo da pey; la web lo dibuja. */
  qrString?: string;
  url?: string;
  /** La web lo dibuja como la solicitud de pago en la app del banco. */
  simulatedPush?: SimulatedPush;
  createdAt: string;
}
