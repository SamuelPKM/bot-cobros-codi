import {
  buildCreditNoteInput,
  creditNoteExternalId,
} from './credit-note.policy';

const base = {
  chargeId: 42,
  code: 'ABCD2345',
  subtotalCents: 11600,
  taxRate: 0.16,
  globalUuid: '11111111-2222-4333-8444-555555555555',
  zip: '44100',
  priorNotes: 0,
};

describe('creditNoteExternalId', () => {
  it('la primera nota de una venta usa cobrale-credit-<id>', () => {
    expect(creditNoteExternalId(42, 0)).toBe('cobrale-credit-42');
  });

  it('una nota posterior (la venta volvió a otra global) lleva consecutivo', () => {
    expect(creditNoteExternalId(42, 1)).toBe('cobrale-credit-42-2');
  });
});

describe('buildCreditNoteInput', () => {
  it('nota de crédito a público en general con relación 01 a la global', () => {
    const input = buildCreditNoteInput(base);
    expect(input.customer).toEqual({
      legalName: 'PUBLICO EN GENERAL',
      taxId: 'XAXX010101000',
      taxSystem: '616',
      zip: '44100',
    });
    expect(input.use).toBe('S01');
    expect(input.paymentForm).toBe('03');
    expect(input.paymentMethod).toBe('PUE');
    expect(input.relatedDocuments).toEqual([
      { relationship: '01', documents: [base.globalUuid] },
    ]);
  });

  it('un concepto con la clave 84111506, unidad ACT y el subtotal sin propina con IVA incluido', () => {
    const input = buildCreditNoteInput(base);
    expect(input.item).toEqual({
      description: 'Venta facturada al cliente (código ABCD2345)',
      productKey: '84111506',
      unitKey: 'ACT',
      price: 116,
      taxRate: 0.16,
    });
  });

  it('respeta la tasa con la que se facturó la venta (0 %)', () => {
    expect(buildCreditNoteInput({ ...base, taxRate: 0 }).item.taxRate).toBe(0);
  });

  it('la clave de idempotencia y el external_id son iguales', () => {
    const input = buildCreditNoteInput(base);
    expect(input.idempotencyKey).toBe('cobrale-credit-42');
    expect(input.externalId).toBe('cobrale-credit-42');
    expect(
      buildCreditNoteInput({ ...base, priorNotes: 1 }).idempotencyKey,
    ).toBe('cobrale-credit-42-2');
  });
});
