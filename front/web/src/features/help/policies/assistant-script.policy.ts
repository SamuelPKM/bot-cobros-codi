import { formatDateTime } from '@/shared/format/format';
import type { HelpFacts, SupportTopic } from '../interfaces/help.interface';
import { nextStep, setupSteps } from './setup-steps.policy';

/**
 * El guion del asistente. No es una IA: cada respuesta sale de aquí, armada con
 * lo que ya sabemos de la configuración del negocio (HelpFacts).
 */

export type AssistantOption =
  | { label: string; next: string }
  | { label: string; href: string }
  /** "Necesito a una persona": abre el buzón con el tema elegido. */
  | { label: string; mailbox: SupportTopic };

export interface AssistantNode {
  says: string[];
  options: AssistantOption[];
}

export type AssistantScript = Record<string, AssistantNode> & { inicio: AssistantNode };

const REJECTIONS: Record<string, string> = {
  signature: 'la firma no coincide: el secreto que guardaste no es el del webhook de tu API key',
  timestamp: 'llegó con la hora desfasada (más de 5 minutos)',
  no_secret: 'todavía no guardas el secreto del webhook',
  malformed: 'llegó incompleto',
};

/** Al final de cada respuesta: ¿se resolvió? Si no, a una persona. */
const solved = (topic: SupportTopic): AssistantOption[] => [
  { label: 'Sí, ya quedó', next: 'resuelto' },
  { label: 'No, quiero que me ayude una persona', mailbox: topic },
  { label: 'Volver al inicio', next: 'inicio' },
];

export function assistantScript(facts: HelpFacts): AssistantScript {
  const steps = setupSteps(facts);
  const pending = steps.filter((s) => !s.done);
  const next = nextStep(steps);

  const start: AssistantOption[] = [
    { label: 'Configurar todo paso a paso', next: 'configurar' },
    { label: 'Me pagaron y el cobro sigue pendiente', next: 'pendiente' },
    { label: 'Al cliente no le llega la solicitud', next: 'push' },
    { label: 'Cobrar con QR o con liga de pago', next: 'qr' },
    ...(facts.isAdmin ? [{ label: 'Invitar a mi equipo', next: 'equipo' }] : []),
    { label: 'Cobrar desde WhatsApp', next: 'whatsapp' },
    ...(facts.invoicing ? [{ label: 'Facturar a mis clientes', next: 'factura' }] : []),
    ...(facts.onlineStore ? [{ label: 'Mi tienda en línea', next: 'tienda' }] : []),
    { label: 'Es otra cosa', mailbox: 'otro' as const },
  ];

  return {
    inicio: {
      says: [
        `¡Hola, ${facts.name}! Soy el asistente de Cóbrale. No soy una inteligencia artificial: te guío con pasos y reviso tu configuración por ti.`,
        '¿Con qué te ayudo?',
      ],
      options: start,
    },

    configurar: {
      says: [
        pending.length === 0
          ? 'Revisé tu configuración y está completa. ¡Todo listo para cobrar!'
          : `Revisé tu configuración: llevas ${steps.length - pending.length} de ${steps.length} pasos.`,
        ...steps.map((s) => `${s.done ? '✅' : '⬜'} ${s.title}`),
        ...(next ? [`Te sugiero seguir con «${next.title}». ${next.detail}`] : []),
      ],
      options: [
        ...(next ? [{ label: `${next.action}: ${next.title}`, href: next.href }] : []),
        { label: 'Ver la lista con detalle', href: '#configuracion' },
        { label: 'Volver al inicio', next: 'inicio' },
      ],
    },

    pendiente: pendingNode(facts),

    push: {
      says: [
        'La solicitud de cobro llega a la app del banco de tu cliente, no por SMS ni por WhatsApp.',
        '1. Revisa que el celular sea el que tiene registrado en CoDi en su banco (10 dígitos, sin +52).',
        '2. Pídele que abra la app de su banco y busque las notificaciones o la sección CoDi / Cobros.',
        '3. Si en un minuto no le llega, usa el plan B: en el detalle del cobro puedes mostrarle un QR o mandarle una liga de pago. Es el mismo cobro: no se cobra doble.',
      ],
      options: [
        { label: 'Ver mis cobros', href: '/panel/cobros' },
        ...solved('cobros'),
      ],
    },

    qr: {
      says: [
        'En «Cobrar» elige cómo:',
        '• QR: tu cliente lo escanea con la app de su banco. Ideal en el mostrador.',
        '• Liga de pago: la mandas por WhatsApp o correo y paga desde su celular (CoDi o tarjeta).',
        'Los QR que siguen esperando pago los encuentras en «QR vigentes», por si el cliente regresa.',
      ],
      options: [
        { label: 'Hacer un cobro', href: '/panel/cobros/nuevo' },
        { label: 'Ver QR vigentes', href: '/panel/qr' },
        ...solved('cobros'),
      ],
    },

    equipo: {
      says: [
        facts.teamSize !== null && facts.teamSize > 1
          ? `Tu equipo ya tiene ${facts.teamSize} personas.`
          : 'Todavía cobras tú solo.',
        'En «Equipo» generas una invitación y se la mandas. Cada quien entra con su usuario: puede cobrar, pero no ve tus cuentas ni cambia ajustes. Si quieres, ponle un monto máximo por cobro.',
      ],
      options: [{ label: 'Ir a Equipo', href: '/panel/equipo' }, ...solved('equipo')],
    },

    whatsapp: {
      says: facts.whatsappLinked
        ? [
            'Tu WhatsApp ya está ligado.',
            'Escribe, por ejemplo: «cobra 150 a 5512345678 corte». Te confirmo antes de mandarlo y te aviso con «✅ Pagado» cuando llegue.',
          ]
        : [
            'Todavía no ligas tu WhatsApp.',
            'En Ajustes → WhatsApp genera un código y mándalo por WhatsApp al número de Cóbrale. Desde ese momento puedes cobrar escribiendo un mensaje.',
          ],
      options: [
        { label: facts.whatsappLinked ? 'Ver ajustes de WhatsApp' : 'Ligar mi WhatsApp', href: '/panel/ajustes?seccion=whatsapp' },
        ...solved('whatsapp'),
      ],
    },

    factura: {
      says: !facts.invoicing
        ? ['La facturación no está disponible en este momento.']
        : facts.invoicing.ready
          ? [
              'Tu facturación está lista.',
              'Cada cobro pagado trae un código: mándaselo a tu cliente y él pide su factura en línea. Lo que nadie factura entra en la factura global.',
            ]
          : [
              'Para facturar te falta:',
              ...(facts.invoicing.pendingSteps.length
                ? facts.invoicing.pendingSteps.map((s) => `• ${s}`)
                : ['• Completar tus datos fiscales.']),
              'Todo se hace en Ajustes → Facturación.',
            ],
      options: [{ label: 'Ir a Facturación', href: '/panel/ajustes?seccion=facturacion' }, ...solved('facturacion')],
    },

    tienda: {
      says: facts.onlineStore?.linked
        ? [
            `Tu tienda ${facts.onlineStore.storeName} está conectada.`,
            'Los QR de los pedidos que esperan pago aparecen en «QR vigentes», junto a los de Cóbrale.',
          ]
        : [
            'Si vendes en WooCommerce con el plugin «CoDi con pey», puedes ver aquí los QR de tus pedidos.',
            '1. En WordPress: WooCommerce → Ajustes → Pagos → CoDi (pey).',
            '2. En la sección «Cóbrale», da clic en «Generar código para Cóbrale».',
            '3. Pega el código en Ajustes → Tienda en línea.',
          ],
      options: [
        facts.onlineStore?.linked
          ? { label: 'Ver QR vigentes', href: '/panel/qr' }
          : { label: 'Conectar mi tienda', href: '/panel/ajustes?seccion=tienda' },
        ...solved('tienda-en-linea'),
      ],
    },

    resuelto: {
      says: ['¡Qué bueno! Si necesitas algo más, aquí sigo.'],
      options: [{ label: 'Volver al inicio', next: 'inicio' }],
    },
  };
}

/** "Me pagaron y sigue pendiente": la respuesta depende de los avisos de pago. */
function pendingNode(facts: HelpFacts): AssistantNode {
  const check = [
    'Cuando tu cliente paga, su banco avisa a pey en segundos y pey le avisa a Cóbrale. Además, Cóbrale le pregunta a pey cada minuto por los cobros pendientes.',
    'Si pasan más de 10 minutos: confirma con tu cliente que el pago sí salió de su app (que no solo lo vio), y abre el cobro: ahí dice si pey lo rechazó.',
  ];
  if (!facts.pey) {
    return {
      says: [...check, 'Si sigue igual, pídele al administrador que revise Ajustes → Avisos de pago.'],
      options: [{ label: 'Ver mis cobros', href: '/panel/cobros' }, ...solved('avisos-de-pago')],
    };
  }
  if (!facts.pey.webhookConfigured) {
    return {
      says: [
        'Encontré algo: tus avisos de pago todavía no están activos.',
        'Sin ellos, el cobro se confirma cuando Cóbrale le pregunta a pey (cada minuto), así que tarda un poco más. Actívalos en 2 minutos con el asistente:',
      ],
      options: [{ label: 'Activar avisos de pago', href: '/panel/conectar' }, ...solved('avisos-de-pago')],
    };
  }
  if (facts.pey.lastRejection) {
    return {
      says: [
        `Encontré algo: pey sí te manda avisos, pero el último lo rechazamos porque ${REJECTIONS[facts.pey.lastRejection] ?? 'no pasó la revisión'}.`,
        'Vuelve a copiar el secreto (empieza con whsec_) del webhook de tu API key en pey y pégalo en el asistente de conexión.',
      ],
      options: [{ label: 'Revisar la conexión', href: '/panel/conectar' }, ...solved('avisos-de-pago')],
    };
  }
  return {
    says: [
      facts.pey.lastWebhookAt
        ? `Tus avisos de pago están activos; el último llegó el ${formatDateTime(facts.pey.lastWebhookAt)}.`
        : 'Tus avisos de pago están activos (todavía no llega el primero).',
      ...check,
    ],
    options: [{ label: 'Ver mis cobros', href: '/panel/cobros' }, ...solved('avisos-de-pago')],
  };
}
