import { demoTexts, maskPhone } from './demo-texts';

describe('demoTexts', () => {
  it('la bienvenida nombra al negocio, los comandos (con el push simulado) y el tope', () => {
    const text = demoTexts.welcome('Tacos Demo', 150);
    expect(text).toContain('*Tacos Demo*');
    expect(text).toMatch(/qr 0\.01[\s\S]*liga 0\.01[\s\S]*cobra 0\.01/);
    expect(text).toMatch(/simulamos el cobro al celular/);
    expect(text).toContain('$1.50');
  });

  it('el push simulado dice que no se manda nada al celular', () => {
    const text = demoTexts.pushSimulated(1, '55 •••• 5678');
    expect(text).toMatch(/Simulación/);
    expect(text).toContain('55 •••• 5678');
    expect(text).toMatch(/no se manda nada a ese celular ni se cobra/);
  });

  it('enmascara el celular: solo los últimos 4 dígitos', () => {
    expect(maskPhone('5512345678')).toBe('55 •••• 5678');
  });

  it('explica el límite de cobros por hora', () => {
    expect(demoTexts.tooManyCharges(5)).toMatch(/límite de 5 cobros por hora/);
  });
});
