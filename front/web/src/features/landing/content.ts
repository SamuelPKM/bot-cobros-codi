/**
 * Textos y datos de la página de inicio (la landing). Para cambiar un precio, una
 * pregunta o el contacto, edita este archivo; las secciones solo los acomodan.
 *
 * `pricing` y `contact` empiezan en `null`: mientras estén así, su parte no se
 * muestra en producción, y en desarrollo aparece un aviso de "Pendiente".
 *
 * Los montos, horas y nombres de las ventanas (chat, corte de hoy) son datos de
 * muestra de la interfaz, como los que verías en tu propia cuenta.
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

/** La acción principal: se lee igual en la barra, el hero y el cierre. */
export const mainAction = 'Registrar mi negocio';
export const demoAction = 'Probar la demo';

export const hero = {
  pill: 'Demo con cobros reales de hasta $1.00',
  title: 'Cobra con un mensaje. Te pagan desde su banco.',
  lede: 'Cobros CoDi para negocios en México, sin terminal. Tu cliente acepta el cobro con un toque en la app de su banco y te avisamos al instante; si no le llega, cobras con QR o liga.',
};

/** Para quién: tres oficios con su monto y su momento de cobro. */
export const audience = {
  title: 'Deja de revisar transferencias a mano',
  lede: 'Si cobras en efectivo o pides transferencias y luego revisas el banco, Cóbrale te avisa en cuanto entra el pago. Sin rentar terminal y sin que tu cliente instale nada.',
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
      text: 'Terminas el trabajo y mandas una liga de pago por chat. Si pide factura, le llega un código para sacarla él mismo.',
    },
  ],
};

/** La ventana del hero: un cobro por WhatsApp de principio a fin. */
export const heroWindow = {
  label: 'Ventana de WhatsApp con Cóbrale: se manda un cobro de $150 por un corte de pelo y llega el aviso de pago recibido',
  charges: [
    { initials: 'CP', tone: '#bfe3cf', title: 'Corte de pelo', time: '13:02', line: '$150.00 · Pagado', on: true },
    { initials: 'CC', tone: '#f3d9a8', title: 'Comida corrida', time: '12:40', line: '$104.50 · con propina 10 %' },
    { initials: 'FC', tone: '#c9d8ef', title: 'Fuga en cocina', time: '11:15', line: '$1,200.00 · liga enviada' },
  ],
  command: 'cobra 150 a 5512345678 corte de pelo',
  sent: 'Solicitud CoDi enviada a 55 1234 5678',
  paidTitle: 'Pago recibido',
  paidAmount: '$150.00',
  paidLine: 'Corte de pelo · clave de rastreo CODI2611241302A7F3',
};

export const methods = {
  title: 'Un cobro, tres formas de pagarlo.',
  titleMuted: 'Si no le llega el aviso, el mismo cobro sale en QR o en liga.',
  push: {
    title: 'Manda el cobro al celular',
    text: 'Escribes el monto y el número. La solicitud CoDi llega a la app de su banco y acepta con un toque.',
  },
  qr: {
    title: 'Muestra un QR en el mostrador',
    text: 'Lo enseñas en la app o en la web, o te llega como imagen por WhatsApp para tenerlo a la mano.',
  },
  link: {
    title: 'Manda una liga de pago',
    text: 'Para cobrar a distancia por cualquier chat. Tu cliente paga con CoDi o con tarjeta; vence en 24 horas.',
  },
  tip: {
    title: 'Cobra la propina en el mismo pago',
    text: 'Eliges 10, 15 o 20 % al cobrar. Tu cliente paga un solo total y en tus reportes la propina va aparte.',
  },
};

export const safety = {
  title: 'Un cobro sale una sola vez',
  lede: 'Si la red falla a la mitad de un envío, Cóbrale no lo reintenta solo: te avisa a ti antes que arriesgar dos cargos al mismo cliente.',
  points: [
    { title: 'Revisa cada pago con pey', text: 'Antes de marcar un cobro como pagado, consulta la operación y compara el monto.' },
    { title: 'Guarda tus llaves cifradas', text: 'Tu API key y tus secretos se guardan cifrados con AES-256-GCM.' },
    { title: 'Deja el dinero en tu cuenta', text: 'Usas tu propia cuenta de pey: los pagos llegan directo a ti.' },
  ],
};

export const invoice = {
  title: 'Factura a tu cliente con un código',
  text: 'Cada pago confirmado genera un código de 8 caracteres. Tu cliente lo escribe en la página de facturación, captura su RFC y descarga su CFDI.',
  facts: ['Factura timbrada en PDF y XML', 'Tu CSD se configura una sola vez', 'La propina no se factura'],
  link: 'Ver la página de facturación',
};

export const team = {
  title: 'Tú ves todo; cada vendedor, lo suyo',
  text: 'El administrador maneja el negocio y el equipo. Cada vendedor cobra con su propio acceso y solo ve sus cobros.',
  names: [
    { name: 'Dos roles', line: 'Administrador y vendedor' },
    { name: 'Tope por vendedor', line: 'Un monto máximo por persona' },
    { name: 'Reportes de 7, 30 y 90 días', line: 'Ticket promedio y hora pico' },
    { name: 'Descarga en CSV', line: 'Hasta 93 días para tu contador' },
  ],
};

export const channels = {
  title: 'Cobra desde WhatsApp, la app o la web',
  lede: 'Una sola cuenta: lo que cobras en uno aparece en los otros dos.',
  tabs: [
    {
      id: 'whatsapp',
      label: 'Por WhatsApp',
      text: 'Vinculas tu número con un código de 6 dígitos y cobras escribiendo como a una persona. Escribe “resumen” y te dice lo cobrado hoy.',
    },
    {
      id: 'app',
      label: 'En la app',
      text: 'Para quien cobra en el negocio: un cobro nuevo en segundos y el aviso “Pago recibido” en su celular.',
    },
    {
      id: 'web',
      label: 'En la web',
      text: 'Registro, equipo, conexión con pey, facturación y reportes. Lo que cobras por WhatsApp aparece aquí también.',
    },
  ],
};

/** Cómo empiezas: el asistente con pey y lo que necesitas. */
export const steps = {
  title: 'De cero a tu primer cobro en una tarde',
  lede: 'Necesitas una cuenta de pey con API key habilitada para CoDi. Cóbrale se conecta a ella y el dinero llega a tu cuenta, no pasa por nosotros.',
  items: [
    {
      title: 'Registra tu negocio',
      text: 'Un asistente de tres pasos conecta tu cuenta de pey. Validamos tu API key con pey antes de guardar nada.',
    },
    { title: 'Suma a tu equipo', text: 'Agrega vendedores o mándales una invitación de un solo uso que dura 7 días.' },
    { title: 'Cobra', text: 'Desde la app, la web o WhatsApp: monto, concepto, propina si aplica y número del cliente.' },
    { title: 'Recibe el aviso', text: 'Cuando el cliente paga te llega “Pago recibido” con la clave de rastreo, y el código de factura queda listo.' },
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
    answer: `[Una cuenta de pey](${routes.peyPortal}) con API key habilitada para CoDi. Al registrarte, un asistente de tres pasos te ayuda a conectarla.`,
  },
  {
    question: '¿El dinero pasa por Cóbrale?',
    answer: 'No. Cada negocio usa su propia cuenta de pey, así que los pagos llegan directo a ti. Cóbrale crea los cobros, te avisa y lleva tus cortes.',
  },
  {
    question: 'Compré en un negocio con Cóbrale. ¿Cómo facturo?',
    answer:
      'Entra a [la página de facturación](/facturar) con el código que te dieron, captura tu RFC, régimen, uso del CFDI y código postal, y descarga tu PDF y XML.',
  },
  {
    question: '¿Cómo funciona la demo?',
    answer: 'Usa el mismo asistente que WhatsApp, en una página web. Los cobros son reales, con QR o liga y de hasta $1.00.',
  },
  {
    question: '¿Cóbrale es oficial de Banxico o de pey?',
    answer: 'No. Es un producto independiente que usa la API de pey. CoDi es la plataforma de cobros digitales de Banco de México.',
  },
];

export const faqHead = {
  title: 'Preguntas',
  lede: 'Lo que más nos preguntan antes de registrarse.',
};

export const closing = {
  title: 'Registra tu negocio en Cóbrale',
  lede: 'Conecta tu cuenta de pey y manda tu primer cobro hoy. ¿Quieres verlo antes? La demo cobra de verdad, hasta $1.00.',
};

export const footer = {
  tagline: 'Cobros con CoDi para negocios en México',
  disclaimer: 'Cóbrale no es un producto oficial de pey ni de Banco de México. CoDi® es una marca de Banco de México.',
};

/** Enlaces del menú superior. */
export const navLinks = [
  { href: '#factura', label: 'Factura' },
  { href: '#equipo', label: 'Equipo' },
  { href: '#canales', label: 'Canales' },
  { href: '#preguntas', label: 'Preguntas' },
];

/** El menú de "Cobros": cada forma de cobro tiene su tarjeta. */
export const chargeMenu = [
  { href: '#push', label: 'Al celular', line: 'Solicitud CoDi a su banco' },
  { href: '#qr', label: 'QR', line: 'Para el mostrador' },
  { href: '#liga', label: 'Liga de pago', line: 'Para cobrar a distancia' },
  { href: '#propina', label: 'Propina', line: 'En el mismo pago' },
];
