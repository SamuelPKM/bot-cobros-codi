/**
 * Textos y datos de la página de inicio (la landing). Para cambiar un precio, una
 * pregunta o el contacto, edita este archivo; las secciones solo los acomodan.
 *
 * `pricing` y `contact` empiezan en `null`: mientras estén así, su sección no se
 * muestra en producción, y en desarrollo aparece un aviso de "Pendiente".
 */

export interface Plan {
  /** Nombre del plan, por ejemplo "Negocio". */
  name: string;
  /** Precio ya formateado, por ejemplo "$299". */
  price: string;
  /** Lo que va junto al precio, por ejemplo "al mes, IVA incluido". */
  period: string;
  /** Lo que incluye, una línea por punto. */
  includes: string[];
  /** Periodo de prueba o condiciones, por ejemplo "Los primeros 30 días son gratis." */
  conditions?: string;
}

export interface Contact {
  /** Número de WhatsApp tal como se muestra, por ejemplo "55 1234 5678". */
  whatsapp?: string;
  /** Correo de contacto. */
  email?: string;
}

/** Plan y precio. `null` mientras el equipo no lo decida. */
export const pricing: Plan | null = null;

/** Contacto para dudas antes de registrarse. `null` mientras no haya datos. */
export const contact: Contact | null = null;

/** Lo que el precio incluye cuando `pricing` todavía no está definido (vista en desarrollo). */
export const defaultIncludes = [
  'Cobros por push, QR y liga',
  'App, web y WhatsApp',
  'Propina y código de factura',
  'Reportes y descarga en CSV',
];

export const routes = {
  register: '/registro',
  login: '/entrar',
  demo: '/demo',
  privacy: '/privacidad',
  /** Portal donde el cliente final saca su factura con el código de su compra. */
  invoicePortal: '/facturar',
  peyPortal: 'https://portal.mipey.mx',
} as const;

export const hero = {
  eyebrow: 'Cobros con CoDi · México',
  titleStart: 'Cobra con un mensaje.',
  titleMark: 'Te pagan',
  titleEnd: 'desde su banco.',
  lede:
    'Cóbrale manda la solicitud de pago CoDi directo al celular de tu cliente. Si no le llega, tienes QR y liga de pago de respaldo. Cuando paga, te avisamos al instante y le puedes dar factura. Funciona desde la app, la web y WhatsApp.',
  demoNote: 'La demo cobra de verdad con QR o liga, hasta $1.00 por cobro.',
  facts: ['Sin terminal física', 'Dinero directo a tu cuenta', 'Factura con un código'],
};

export interface ChatMessage {
  from: 'seller' | 'bot';
  time: string;
  /** Texto del mensaje; `**texto**` se muestra en negritas. */
  text: string;
  paid?: { amount: string; trackingKey: string };
}

export const chat: ChatMessage[] = [
  { from: 'seller', time: '13:02', text: 'cobra 150 a 5512345678 corte de pelo' },
  {
    from: 'bot',
    time: '13:02',
    text: 'Cobro de **$150.00** a 55 1234 5678 por "corte de pelo". ¿Lo mando? Responde **sí** o **no**.',
  },
  { from: 'seller', time: '13:02', text: 'sí' },
  {
    from: 'bot',
    time: '13:02',
    text: '📲 Listo, le llegó la solicitud CoDi a tu cliente. Si no la ve, escribe **liga** y te doy la liga de este mismo cobro.',
  },
  { from: 'bot', time: '13:03', text: '', paid: { amount: '$150.00', trackingKey: 'CODI2611241302A7F3' } },
];

export const audience = {
  eyebrow: 'Para quien vive de su oficio',
  title: 'Deja de revisar transferencias a mano.',
  lede:
    'Si cobras en efectivo o pides que te transfieran y luego revisas el banco para confirmar, Cóbrale te avisa en cuanto entra el pago. Sin rentar terminal y sin que tu cliente instale nada: paga desde la app de su banco.',
  trades: [
    {
      trade: 'Barbería',
      amount: '$150',
      text: 'Le mandas el cobro al celular mientras se levanta de la silla. Antes de que llegue a la puerta ya te avisó que pagó.',
    },
    {
      trade: 'Fonda',
      amount: '$95 + 10 %',
      text: 'QR en el mostrador para la comida corrida, con la propina en el mismo pago y separada en tu corte.',
    },
    {
      trade: 'Plomería',
      amount: '$1,200',
      text: 'Terminas el trabajo y mandas una liga de pago por chat. Si el cliente pide factura, le llega un código para sacarla él mismo.',
    },
  ],
};

export type MethodIcon = 'push' | 'qr' | 'link';

export const methods = {
  eyebrow: 'Tres formas de cobrar el mismo pedido',
  title: 'Si el plan A falla, el cobro sigue vivo.',
  lede:
    'Un cobro no se pierde porque el cliente cambió de celular o no vio la notificación. Desde el mismo cobro generas un QR o una liga, sin volver a capturar nada.',
  items: [
    {
      plan: 'Plan A · Push',
      icon: 'push' as MethodIcon,
      title: 'Al celular del cliente',
      text: 'Escribes el monto y el número. Tu cliente recibe la solicitud CoDi en la app de su banco y acepta con un toque.',
    },
    {
      plan: 'Plan B · QR',
      icon: 'qr' as MethodIcon,
      title: 'QR en tu pantalla',
      text: 'Para cobrar en mostrador. Lo muestras en la app o en la web, o te llega como imagen por WhatsApp.',
    },
    {
      plan: 'Plan C · Liga',
      icon: 'link' as MethodIcon,
      title: 'Liga de pago',
      text: 'Para cobrar a distancia. Mándala por cualquier chat; tu cliente paga con CoDi o con tarjeta. Vence en 24 horas.',
    },
  ],
};

export const tipAndInvoice = {
  eyebrow: 'Propina y factura',
  title: 'Lo que pasa después del cobro, también resuelto.',
  tip: {
    title: 'Propina en el mismo pago',
    text: 'Al cobrar eliges la propina. Tu cliente paga un solo CoDi por el total, y en tus reportes el cobro y la propina aparecen por separado.',
    options: ['Sin propina', '10 %', '15 %', '20 %', 'Otra'],
    selected: '10 %',
    lines: [
      { label: 'Comida corrida', amount: '$95.00' },
      { label: 'Propina 10 %', amount: '$9.50' },
    ],
    total: { label: 'Total a pagar', amount: '$104.50' },
  },
  invoice: {
    title: 'Factura sin capturar datos del cliente',
    text: 'Cuando te pagan, Cóbrale genera un código de factura. Se lo mandas a tu cliente por WhatsApp o correo (en cobros al celular le llega solo) y él saca su CFDI cuando quiera.',
    sampleCode: 'K7Q2M9XP',
    sampleNote: 'Código de ejemplo. Uno por cada pago confirmado.',
    steps: [
      'Tu cliente entra a [la página de facturación](/facturar) con su código.',
      'Captura su RFC, régimen fiscal, uso del CFDI, código postal y correo.',
      'Descarga su factura timbrada.',
    ],
    files: ['PDF', 'XML'],
    note: 'Configuras tus datos fiscales y tu CSD una sola vez desde Ajustes. No necesitas contratar otro servicio de facturación. La propina no se factura.',
    /** Llamado para quien llega con un código de compra. */
    portalCta: '¿Te dieron un código? Factura tu compra',
  },
};

export const steps = {
  eyebrow: 'Cómo funciona',
  title: 'De cero a tu primer cobro en una tarde.',
  lede:
    'Cóbrale se conecta con tu propia cuenta de pey, el proveedor que procesa los pagos CoDi. El dinero llega a tu cuenta, no pasa por nosotros.',
  items: [
    {
      title: 'Registra tu negocio',
      text: 'Un asistente de tres pasos te guía para conectar tu cuenta de pey. Validamos tu API key con pey antes de guardar nada.',
    },
    { title: 'Suma a tu equipo', text: 'Agrega vendedores o mándales una invitación de un solo uso que dura 7 días.' },
    {
      title: 'Cobra',
      text: 'Desde la app, la web o WhatsApp: monto, concepto, propina si aplica y número del cliente. Elige push, QR o liga.',
    },
    {
      title: 'Recibe el aviso',
      text: 'Cuando el cliente paga, te llega "Pago recibido" con la clave de rastreo, y el código de factura queda listo.',
    },
  ],
};

export type ChannelIcon = 'whatsapp' | 'phone' | 'web';

export const channels = {
  eyebrow: 'App, web y WhatsApp',
  title: 'Cobra desde donde ya estás.',
  lede: 'Los tres usan la misma cuenta y los mismos cobros. Lo que cobras por WhatsApp aparece en la app y en la web.',
  items: [
    {
      icon: 'whatsapp' as ChannelIcon,
      title: 'WhatsApp',
      text: 'Vincula tu número con un código de 6 dígitos desde tu panel y cobra escribiendo como le escribirías a alguien.',
      commands: [
        { command: 'cobra 150 a 5512345678 corte', meaning: 'al celular' },
        { command: 'qr 150 corte', meaning: 'QR para el mostrador' },
        { command: 'liga 150 corte', meaning: 'liga para mandar' },
        { command: 'resumen', meaning: 'lo cobrado hoy' },
      ],
    },
    {
      icon: 'phone' as ChannelIcon,
      title: 'App para tu equipo',
      text: 'Para quien cobra en el negocio. Nuevo cobro en segundos y el estado cambia a "✅ Pagado" en vivo.',
      points: [
        'Aviso "Pago recibido" en el celular',
        'Plan B con QR o liga del mismo cobro',
        'Lo cobrado hoy, lo pendiente y lo vencido',
      ],
    },
    {
      icon: 'web' as ChannelIcon,
      title: 'Panel web',
      text: 'Donde administras todo: registro, equipo, conexión con pey, facturación, reportes y descargas.',
      points: ['Cobros con push, QR o liga', 'Invitaciones y topes por vendedor', 'Reportes y CSV para tu contador'],
    },
  ],
};

export const team = {
  eyebrow: 'Equipo y reportes',
  title: 'Tú ves todo. Cada vendedor ve lo suyo.',
  features: [
    {
      title: 'Dos roles claros',
      text: 'El administrador maneja el negocio y el equipo. El vendedor crea cobros y sólo ve los suyos.',
    },
    {
      title: 'Tope por vendedor',
      text: 'Define el monto máximo que cada persona puede cobrar y desactiva cuentas cuando alguien se va.',
    },
    { title: 'Corte de hoy', text: 'Pagado, pendiente y expirado del día, desglosado por persona.' },
    {
      title: 'Reportes de 7, 30 y 90 días',
      text: 'Lo cobrado contra el periodo anterior, ticket promedio, tasa de pago, hora pico y cuánto entra por push, QR y liga.',
    },
    { title: 'Exporta a Excel', text: 'Descarga en CSV hasta 93 días de cobros para tu contador.' },
  ],
  receipt: {
    title: 'Corte de hoy',
    date: 'lun 30 nov 2026 · 18:40',
    totals: { paid: '$7,480.00', pending: '$1,150.00', expired: '$320.00' },
    rows: [
      { seller: 'Mostrador', charges: 14, tips: '$310.00', paid: '$3,920.00' },
      { seller: 'Repartidor 1', charges: 9, tips: '$180.00', paid: '$2,410.00' },
      { seller: 'Repartidor 2', charges: 5, tips: '$95.00', paid: '$1,150.00' },
    ],
  },
};

export const trust = {
  eyebrow: 'Confianza',
  title: 'Diseñado para no cobrar dos veces.',
  main: {
    title: 'Un cobro se envía una vez. Nunca se reintenta solo.',
    text: 'Si la red falla a la mitad de un envío, Cóbrale no vuelve a mandar la solicitud por su cuenta. Te avisa a ti antes que arriesgarse a que tu cliente reciba dos cargos por el mismo pedido.',
  },
  others: [
    {
      title: 'Pagado quiere decir pagado',
      text: 'Antes de marcar un cobro como pagado consultamos la operación con pey y comparamos el monto. El aviso sólo sale cuando todo coincide.',
    },
    {
      title: 'Tus llaves, cifradas',
      text: 'Tu API key y tus secretos se guardan cifrados con AES-256-GCM. Cada negocio sólo ve su propia información.',
    },
  ],
};

export interface Faq {
  question: string;
  /** Texto de la respuesta; `[texto](url)` se muestra como enlace. */
  answer: string;
}

export const faqs: Faq[] = [
  {
    question: '¿Qué necesito para usar Cóbrale?',
    answer: `Una cuenta de pey con una API key habilitada para CoDi. Si todavía no tienes, ábrela en [portal.mipey.mx](${routes.peyPortal}) y crea ahí el perfil de tu negocio. Al registrarte en Cóbrale, un asistente de tres pasos te ayuda a conectarla. Para cobrar por WhatsApp sólo vinculas tu número desde el panel.`,
  },
  {
    question: '¿El dinero pasa por Cóbrale?',
    answer:
      'No. Cada negocio usa su propia cuenta de pey, así que los pagos llegan directo a ti. Cóbrale crea los cobros, te avisa, lleva tus cortes y te ayuda a facturar.',
  },
  {
    question: '¿Puedo darle factura a mi cliente?',
    answer:
      'Sí. Cada pago confirmado tiene un código de factura. Tu cliente lo usa en [la página de facturación](/facturar), captura sus datos fiscales y descarga su PDF y XML. Tú sólo configuras tus datos fiscales y tu CSD una vez.',
  },
  {
    question: 'Compré en un negocio que usa Cóbrale. ¿Cómo saco mi factura?',
    answer:
      'Entra a [la página de facturación](/facturar) y escribe el código que te dio el negocio (8 caracteres, por ejemplo ABCD-2345). Revisas la compra, capturas tu RFC, régimen, uso del CFDI, código postal y correo, y descargas tu factura en PDF y XML.',
  },
  {
    question: '¿Cómo funciona la propina?',
    answer:
      'Al crear el cobro eliges sin propina, 10 %, 15 %, 20 % u otra cantidad. Tu cliente paga una sola vez por el total, y en tus reportes la propina aparece aparte. La factura se hace sin la propina.',
  },
  {
    question: '¿Qué pasa si a mi cliente no le llega la notificación?',
    answer:
      'Desde el mismo cobro generas un QR para que lo escanee o una liga para que pague con CoDi o tarjeta. No tienes que capturar el cobro otra vez.',
  },
  {
    question: '¿Hay app para el celular?',
    answer:
      'Sí, hay una app para quien cobra en el negocio, con avisos de "Pago recibido". El registro, el equipo, la facturación y los reportes se manejan desde el panel web.',
  },
  {
    question: '¿Cómo funciona la demo?',
    answer:
      'La demo usa el mismo asistente que WhatsApp, en una página web. Los cobros son reales, con QR o liga y de hasta $1.00. No manda solicitudes al celular de nadie.',
  },
  {
    question: '¿Cóbrale es un producto oficial de Banxico o de pey?',
    answer:
      'No. Cóbrale es un producto independiente que usa la API de pey para generar cobros CoDi. CoDi es la plataforma de cobros digitales de Banco de México.',
  },
];

export const closing = {
  eyebrow: 'Empieza hoy',
  title: 'Tu próximo cobro puede llegar en un mensaje.',
};

export const footer = {
  tagline: 'Cobros con CoDi para negocios en México',
  disclaimer: 'Cóbrale no es un producto oficial de pey ni de Banco de México. CoDi® es una marca de Banco de México.',
};

/** Enlaces del menú superior; los de secciones ocultas se quitan solos. */
export const navLinks = [
  { href: '#metodos', label: 'Formas de cobro' },
  { href: '#factura', label: 'Propina y factura' },
  { href: '#canales', label: 'Canales' },
  { href: '#equipo', label: 'Equipo y reportes' },
  { href: '#precio', label: 'Precio' },
  { href: '#preguntas', label: 'Preguntas' },
  { href: routes.invoicePortal, label: 'Facturar' },
];
