import type { FacturapiOrganization } from '../interfaces/facturapi-api.interface';
import { localStatus, organizationStatus } from './organization-status.policy';

const org = (
  patch: Partial<FacturapiOrganization> = {},
): FacturapiOrganization => ({
  id: 'org_1',
  legal: {
    legalName: 'Tacos Ana',
    taxId: null,
    taxSystem: '601',
    zip: '44940',
  },
  certificate: { uploaded: false, expiresAt: null },
  isProductionReady: false,
  pendingSteps: [],
  ...patch,
});

describe('organizationStatus', () => {
  it('test: basta con los datos fiscales', () => {
    expect(
      organizationStatus(
        org({
          pendingSteps: [{ type: 'certificate' }, { type: 'manifiesto' }],
        }),
        'test',
      ),
    ).toEqual({ ready: true, pendingSteps: [], manifestoSigned: null });
  });

  it('test: faltan datos fiscales', () => {
    expect(
      organizationStatus(org({ pendingSteps: [{ type: 'legal' }] }), 'test'),
    ).toMatchObject({ ready: false, pendingSteps: ['Datos fiscales'] });
  });

  it('live: lista los pasos en español y en orden, sin el logo', () => {
    const status = organizationStatus(
      org({
        pendingSteps: [
          { type: 'logo' },
          { type: 'manifiesto' },
          { type: 'certificate' },
          { type: 'legal' },
        ],
      }),
      'live',
    );
    expect(status.ready).toBe(false);
    expect(status.pendingSteps).toEqual([
      'Datos fiscales',
      'Certificado (CSD)',
      'Carta manifiesto',
    ]);
    expect(status.manifestoSigned).toBeNull();
  });

  it('live: con CSD, la carta firmada se deduce de que ya no esté pendiente', () => {
    const uploaded = { uploaded: true, expiresAt: '2030-01-01T00:00:00.000Z' };
    expect(
      organizationStatus(
        org({ certificate: uploaded, pendingSteps: [{ type: 'manifiesto' }] }),
        'live',
      ).manifestoSigned,
    ).toBe(false);
    expect(
      organizationStatus(
        org({ certificate: uploaded, isProductionReady: true }),
        'live',
      ),
    ).toEqual({ ready: true, pendingSteps: [], manifestoSigned: true });
  });

  it('live: ready lo dice Facturapi (is_production_ready)', () => {
    expect(
      organizationStatus(org({ isProductionReady: true }), 'live').ready,
    ).toBe(true);
    expect(
      organizationStatus(org({ isProductionReady: false }), 'live').ready,
    ).toBe(false);
  });
});

describe('localStatus (sin poder consultar a Facturapi)', () => {
  it('sin datos fiscales no está listo', () => {
    expect(
      localStatus({ hasLegal: false, certificateUploaded: false }, 'test'),
    ).toEqual({
      ready: false,
      pendingSteps: ['Datos fiscales'],
      manifestoSigned: null,
    });
  });

  it('en test con datos fiscales basta; en live falta CSD y carta', () => {
    expect(
      localStatus({ hasLegal: true, certificateUploaded: false }, 'test').ready,
    ).toBe(true);
    expect(
      localStatus({ hasLegal: true, certificateUploaded: false }, 'live'),
    ).toMatchObject({
      ready: false,
      pendingSteps: ['Certificado (CSD)', 'Carta manifiesto'],
    });
  });
});
