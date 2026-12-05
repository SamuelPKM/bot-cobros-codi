import { money } from '../../conversations/policies/conversation-texts';

// Textos propios de la demo pública. Los del cobro vienen del motor de conversación.
export const demoTexts = {
  welcome: (businessName: string, maxAmountCents: number) =>
    [
      `Hola, soy *Cóbrale*. En esta demo cobras como parte de *${businessName}* y yo te ayudo a cobrar con CoDi.`,
      '',
      'Prueba cualquiera de estas:',
      '• *qr 0.01 prueba*: te doy un QR para escanear con la app de tu banco.',
      '• *liga 0.01 prueba*: te doy una liga de pago.',
      '• *cobra 0.01 a 5512345678 prueba*: simulamos el cobro al celular. No se manda nada a ese número: ves aquí cómo le llegaría a tu cliente.',
      '',
      `El QR y la liga son cobros reales, de máximo ${money(maxAmountCents)}. En cuanto pagues te aviso aquí.`,
    ].join('\n'),
  pushSimulated: (amountCents: number, phoneMasked: string) =>
    [
      `📲 *Simulación*: así le llegaría a tu cliente (${phoneMasked}) la solicitud de ${money(amountCents)} en la app de su banco.`,
      '',
      'En la demo pública no se manda nada a ese celular ni se cobra. Con una cuenta del negocio, el cobro al celular es real.',
    ].join('\n'),
  tooManyCharges: (limit: number) =>
    `Llegaste al límite de ${limit} cobros por hora de la demo. Vuelve a intentarlo más tarde.`,
  somethingWrong: () =>
    'Algo salió mal de mi lado. Intenta de nuevo en un momento.',
};

/** "5512345678" → "55 •••• 5678": la demo nunca guarda el celular completo. */
export const maskPhone = (phone: string): string =>
  `${phone.slice(0, 2)} •••• ${phone.slice(-4)}`;
