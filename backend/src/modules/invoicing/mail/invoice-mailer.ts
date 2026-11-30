import { SendEmailCommand, SESv2Client } from '@aws-sdk/client-sesv2';

export interface InvoiceMail {
  /** Remitente verificado en SES: `Cóbrale <facturas@dominio>`. */
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
}

/**
 * Por dónde sale el correo del código de facturación. En AWS, Amazon SES; las
 * pruebas lo reemplazan por uno en memoria.
 */
export abstract class InvoiceMailer {
  /** Lanza si SES no lo aceptó. Nunca se reintenta. */
  abstract send(mail: InvoiceMail): Promise<void>;
}

/** SES con las credenciales del rol del servidor (nada de llaves en la configuración). */
export class SesInvoiceMailer extends InvoiceMailer {
  private readonly ses: SESv2Client;

  constructor(region: string) {
    super();
    this.ses = new SESv2Client({ region });
  }

  async send({ from, to, subject, text, html }: InvoiceMail): Promise<void> {
    await this.ses.send(
      new SendEmailCommand({
        FromEmailAddress: from,
        Destination: { ToAddresses: [to] },
        Content: {
          Simple: {
            Subject: { Data: subject, Charset: 'UTF-8' },
            Body: {
              Text: { Data: text, Charset: 'UTF-8' },
              Html: { Data: html, Charset: 'UTF-8' },
            },
          },
        },
      }),
    );
  }
}
