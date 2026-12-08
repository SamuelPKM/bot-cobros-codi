import { describe, expect, it } from 'vitest';
import type { HelpFacts } from '../interfaces/help.interface';
import { assistantScript } from './assistant-script.policy';
import { nextStep, setupSteps } from './setup-steps.policy';

const admin: HelpFacts = {
  name: 'Ana',
  isAdmin: true,
  pey: { apiKeyLast4: 'ab12', webhookConfigured: false, lastWebhookAt: null, lastRejection: null },
  hasPaidCharge: false,
  teamSize: 1,
  whatsappLinked: false,
  invoicing: { ready: false, pendingSteps: ['Datos fiscales'] },
  onlineStore: { linked: false, storeName: null },
};
const seller: HelpFacts = { ...admin, isAdmin: false, pey: null, teamSize: null, invoicing: null, onlineStore: null };

describe('setupSteps', () => {
  it('el siguiente paso es lo obligatorio que falta: primero los avisos de pago', () => {
    const steps = setupSteps(admin);
    expect(steps.map((s) => s.id)).toEqual(['pey', 'avisos', 'cobro', 'equipo', 'whatsapp', 'facturacion', 'tienda']);
    expect(nextStep(steps)?.id).toBe('avisos');
  });

  it('un aviso rechazado deja el paso pendiente aunque el webhook exista', () => {
    const steps = setupSteps({ ...admin, pey: { ...admin.pey!, webhookConfigured: true, lastRejection: 'signature' } });
    expect(steps.find((s) => s.id === 'avisos')).toMatchObject({ done: false });
  });

  it('el vendedor solo ve lo suyo', () => {
    expect(setupSteps(seller).map((s) => s.id)).toEqual(['cobro', 'whatsapp']);
  });
});

describe('assistantScript', () => {
  it('saluda por nombre y aclara que no es una IA', () => {
    expect(assistantScript(admin).inicio.says[0]).toMatch(/Ana.*No soy una inteligencia artificial/);
  });

  it('"me pagaron y sigue pendiente" detecta que faltan los avisos de pago', () => {
    const node = assistantScript(admin).pendiente;
    expect(node.says[0]).toMatch(/avisos de pago todavía no están activos/);
    expect(node.options[0]).toEqual({ label: 'Activar avisos de pago', href: '/panel/conectar' });
    expect(node.options).toContainEqual({ label: 'No, quiero que me ayude una persona', mailbox: 'avisos-de-pago' });
  });

  it('con un aviso rechazado explica por qué', () => {
    const node = assistantScript({ ...admin, pey: { ...admin.pey!, webhookConfigured: true, lastRejection: 'signature' } }).pendiente;
    expect(node.says[0]).toMatch(/la firma no coincide/);
  });

  it('el vendedor no ve opciones de administrador', () => {
    const labels = assistantScript(seller).inicio.options.map((o) => o.label);
    expect(labels).not.toContain('Invitar a mi equipo');
    expect(labels).not.toContain('Facturar a mis clientes');
  });

  it('cada opción "next" lleva a un paso que existe', () => {
    for (const facts of [admin, seller]) {
      const script = assistantScript(facts);
      for (const node of Object.values(script))
        for (const option of node.options) if ('next' in option) expect(script[option.next]).toBeDefined();
    }
  });
});
