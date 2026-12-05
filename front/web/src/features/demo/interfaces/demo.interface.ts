/** GET /demo de la API. */
export interface DemoInfo {
  businessName: string;
  /** Tope por cobro, en pesos. */
  maxAmount: number;
  chargesPerHour: number;
}

/** Push simulado de la demo: la web lo dibuja; no se manda nada al celular. */
export interface SimulatedPush {
  businessName: string;
  amount: number;
  concept: string | null;
  /** "55 •••• 5678" */
  phoneMasked: string;
}

/** Un mensaje como lo da la API (/demo/messages). */
export interface ApiDemoMessage {
  id: number;
  sender: 'visitor' | 'bot';
  text: string;
  qrString?: string;
  url?: string;
  simulatedPush?: SimulatedPush;
  createdAt: string;
}

/** Un mensaje como lo recibe el navegador: el QR ya viene dibujado. */
export interface ChatMessage {
  id: number;
  sender: 'visitor' | 'bot';
  text: string;
  qrImage?: string;
  url?: string;
  simulatedPush?: SimulatedPush;
}

export type DemoResult =
  | { ok: true; messages: ChatMessage[] }
  | { ok: false; status: number; error: string };
