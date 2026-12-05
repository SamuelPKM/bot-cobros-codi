'use client';

import Image from 'next/image';
import { AnimatePresence, m } from 'motion/react';
import { ease } from '../motion';

/**
 * La conversación real con el bot (docs/landing/capturas/whatsapp-cobro.png, 1170×2532):
 * la captura de fondo da el encabezado y la barra de escribir; encima, el fondo del chat se
 * vuelve a pintar con CSS y cada mensaje es un recorte de la misma captura, que aparece a su
 * tiempo. Así el chat "se escribe" con los mensajes reales, sin dibujarlos.
 *
 * Todas las medidas están en pixeles de la captura; u() las pasa a `cqw` del celular.
 */
export const chatShot = {
  src: '/landing/whatsapp-cobro.png',
  width: 1170,
  height: 2532,
  transcript:
    'Chat de WhatsApp con Cóbrale. Escribes: cobra 150 a 5512345678 corte de pelo. Cóbrale: Vas a cobrar $150.00 al 55 1234 5678 por "corte de pelo". Responde sí para enviarlo o no para cancelarlo. Escribes: sí. Cóbrale: Listo, envié el cobro de $150.00 al 55 1234 5678 por "corte de pelo". Tu cliente tiene 6 minutos para aprobarlo en la app de su banco. Te aviso en cuanto pague. Cóbrale: Pagado: $150.00 al 55 1234 5678 por "corte de pelo". Clave de rastreo: CODI20261203191248.',
};

const u = (px: number) => `${(px / (chatShot.width / 100)).toFixed(3)}cqw`;

/** Dónde empieza y termina el área de mensajes. */
const area = { top: 298, bottom: 2300 };
const areaHeight = area.bottom - area.top;
/** El fondo de WhatsApp: un punto cada 42 px. */
const dot = 42;

/** El renglón de "HOY" y los cinco mensajes, en orden (top/bottom en pixeles de la captura). */
const day = { top: 729, bottom: 811 };
const messages = [
  { top: 857, bottom: 1015, from: 'me' },
  { top: 1037, bottom: 1402, from: 'bot' },
  { top: 1412, bottom: 1525, from: 'me' },
  { top: 1547, bottom: 1978, from: 'bot' },
  { top: 2001, bottom: 2284, from: 'bot' },
] as const;
/** La burbuja del bot va de x=30 a x=962. */
const botBubble = { left: 30, width: 932 };

export const chatMessages = messages.length;

interface ChatShotProps {
  /** Cuántos mensajes se ven (0 a 5). */
  shown: number;
  /** "escribiendo…" del bot antes del siguiente mensaje. */
  typing?: boolean;
  /** Resalta un mensaje del bot (índice desde 0). */
  highlight?: number;
  /** Tamaño en pantalla para next/image. */
  sizes: string;
  priority?: boolean;
}

/** Recorta un tramo de la captura (todo el ancho, de top a bottom). */
function Slice({ top, bottom, sizes, eager }: { top: number; bottom: number; sizes: string; eager: boolean }) {
  return (
    <div className="absolute inset-x-0 overflow-hidden" style={{ top: u(top - area.top), height: u(bottom - top) }}>
      <Image
        src={chatShot.src}
        width={chatShot.width}
        height={chatShot.height}
        sizes={sizes}
        alt=""
        loading={eager ? 'eager' : undefined}
        draggable={false}
        className="absolute left-0 h-auto w-full max-w-none select-none"
        style={{ top: u(-top) }}
      />
    </div>
  );
}

export function ChatShot({ shown, typing = false, highlight, sizes, priority = false }: ChatShotProps) {
  const count = Math.max(0, Math.min(shown, messages.length));
  const showTyping = typing && count < messages.length && messages[count].from === 'bot';

  // Como en WhatsApp, lo último que llegó queda abajo, junto a la barra de escribir. El
  // salto va en múltiplos de 42 px para que los puntos del fondo coincidan con los recortes.
  const lastBottom = showTyping ? messages[count].top + 125 : count > 0 ? messages[count - 1].bottom : day.bottom;
  const offset = Math.max(0, Math.floor((area.bottom - 12 - lastBottom) / dot) * dot);

  return (
    <div className="absolute inset-0 bg-[#efeae2]">
      <Image
        src={chatShot.src}
        width={chatShot.width}
        height={chatShot.height}
        sizes={sizes}
        priority={priority}
        alt=""
        draggable={false}
        className="absolute inset-0 h-full w-full select-none"
      />
      <div
        className="absolute inset-x-0 overflow-hidden"
        style={{
          top: u(area.top),
          height: u(areaHeight),
          backgroundColor: '#efeae2',
          backgroundImage: `radial-gradient(circle, #e7e2da ${u(3)}, transparent ${u(3.6)})`,
          backgroundSize: `${u(dot)} ${u(dot)}`,
          backgroundPosition: `${u(-0.5)} ${u(317.5 - dot / 2 - area.top)}`,
        }}
      >
        <m.div
          className="absolute inset-x-0 top-0"
          style={{ height: u(areaHeight) }}
          initial={false}
          animate={{ y: `${(offset / areaHeight) * 100}%` }}
          transition={{ duration: 0.5, ease: ease.out }}
        >
          <Slice top={day.top} bottom={day.bottom} sizes={sizes} eager={priority} />
          <AnimatePresence initial={false}>
            {messages.slice(0, count).map((msg, i) => (
              <m.div
                key={i}
                className="absolute inset-0"
                style={{ transformOrigin: msg.from === 'me' ? `100% ${u(msg.bottom - area.top)}` : `0% ${u(msg.bottom - area.top)}` }}
                initial={{ opacity: 0, scale: 0.94, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.3 } }}
                transition={{ duration: 0.4, ease: ease.out }}
              >
                <Slice top={msg.top} bottom={msg.bottom} sizes={sizes} eager={priority} />
              </m.div>
            ))}
            {showTyping && (
              <m.div
                key="typing"
                aria-hidden="true"
                className="absolute flex items-center justify-center rounded-[3cqw] bg-white shadow-[0_1px_1px_rgb(0_0_0/0.12)]"
                style={{
                  left: u(botBubble.left),
                  top: u(messages[count].top - area.top),
                  width: u(190),
                  height: u(110),
                  gap: u(16),
                }}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
              >
                {[0, 1, 2].map((d) => (
                  <m.span
                    key={d}
                    className="rounded-full bg-[#8696a0]"
                    style={{ width: u(20), height: u(20) }}
                    animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 0.9, repeat: Infinity, delay: d * 0.15 }}
                  />
                ))}
              </m.div>
            )}
          </AnimatePresence>
          {highlight !== undefined && highlight < count && (
            <m.span
              aria-hidden="true"
              className="pointer-events-none absolute rounded-[3cqw] ring-[0.9cqw] ring-pine"
              style={{
                left: u(botBubble.left - 6),
                width: u(botBubble.width + 12),
                top: u(messages[highlight].top - area.top - 6),
                height: u(messages[highlight].bottom - messages[highlight].top + 6),
              }}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: ease.out, delay: 0.25 }}
            />
          )}
        </m.div>
      </div>
    </div>
  );
}
