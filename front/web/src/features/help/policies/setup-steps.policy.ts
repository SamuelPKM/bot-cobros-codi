import type { HelpFacts } from '../interfaces/help.interface';

export interface SetupStep {
  id: string;
  title: string;
  done: boolean;
  /** Qué significa o qué falta, en una frase. */
  detail: string;
  href: string;
  action: string;
  /** Opcional: no cuenta para "todo listo". */
  optional?: boolean;
}

/**
 * Los pasos para dejar el negocio listo, con su estado real. El admin ve todo;
 * el vendedor, solo lo que le toca a él.
 */
export function setupSteps(facts: HelpFacts): SetupStep[] {
  const steps: SetupStep[] = [];
  if (facts.pey) {
    steps.push({
      id: 'pey',
      title: 'Conectar tu cuenta de pey',
      done: true,
      detail: `Cobras con tu API key terminada en ${facts.pey.apiKeyLast4}: el dinero llega directo a tu cuenta.`,
      href: '/panel/ajustes',
      action: 'Ver',
    });
    steps.push({
      id: 'avisos',
      title: 'Activar los avisos de pago',
      done: facts.pey.webhookConfigured && facts.pey.lastRejection === null,
      detail: !facts.pey.webhookConfigured
        ? 'Así tus cobros pasan a «Pagado» en segundos. Sin ellos se confirman hasta un minuto después.'
        : facts.pey.lastRejection
          ? 'pey manda avisos, pero el último no pasó la revisión de firma: revisa el secreto.'
          : facts.pey.lastWebhookAt
            ? 'Activos: pey ya avisó de al menos un pago.'
            : 'Activos. Aún no llega el primer aviso: llegará con tu primer cobro pagado.',
      href: '/panel/conectar',
      action: facts.pey.webhookConfigured ? 'Revisar' : 'Activar',
    });
  }
  steps.push({
    id: 'cobro',
    title: 'Hacer tu primer cobro',
    done: facts.hasPaidCharge,
    detail: facts.hasPaidCharge
      ? 'Ya tienes cobros pagados.'
      : 'Prueba con un monto chico (por ejemplo $1) a tu propio celular o con un QR.',
    href: '/panel/cobros/nuevo',
    action: 'Cobrar',
  });
  if (facts.teamSize !== null) {
    steps.push({
      id: 'equipo',
      title: 'Invitar a tu equipo',
      done: facts.teamSize > 1,
      detail:
        facts.teamSize > 1
          ? `Tu equipo tiene ${facts.teamSize} personas.`
          : 'Cada quien cobra con su usuario, sin ver tus cuentas. Puedes ponerles un monto máximo.',
      href: '/panel/equipo',
      action: 'Invitar',
      optional: true,
    });
  }
  steps.push({
    id: 'whatsapp',
    title: 'Cobrar desde WhatsApp',
    done: facts.whatsappLinked,
    detail: facts.whatsappLinked
      ? 'Tu número ya está ligado: escribe «cobra 150 a 5512345678 corte».'
      : 'Liga tu número y cobra escribiendo un mensaje, sin abrir el panel.',
    href: '/panel/ajustes?seccion=whatsapp',
    action: 'Ligar',
    optional: true,
  });
  if (facts.invoicing) {
    steps.push({
      id: 'facturacion',
      title: 'Facturar tus ventas',
      done: facts.invoicing.ready,
      detail: facts.invoicing.ready
        ? 'Lista: tus clientes piden su factura con el código de su cobro.'
        : `Te falta: ${facts.invoicing.pendingSteps.join(', ') || 'completar tus datos fiscales'}.`,
      href: '/panel/ajustes?seccion=facturacion',
      action: 'Configurar',
      optional: true,
    });
  }
  if (facts.onlineStore) {
    steps.push({
      id: 'tienda',
      title: 'Conectar tu tienda en línea',
      done: facts.onlineStore.linked,
      detail: facts.onlineStore.linked
        ? `Conectada con ${facts.onlineStore.storeName}: sus QR aparecen en QR vigentes.`
        : 'Si vendes en WooCommerce con el plugin «CoDi con pey», ve sus QR aquí mismo.',
      href: '/panel/ajustes?seccion=tienda',
      action: 'Conectar',
      optional: true,
    });
  }
  return steps;
}

/** El primer paso obligatorio que falta; si no falta ninguno, el primer opcional. */
export const nextStep = (steps: SetupStep[]): SetupStep | undefined =>
  steps.find((s) => !s.done && !s.optional) ?? steps.find((s) => !s.done);
