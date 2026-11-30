import {
  InvoiceMailer,
  type InvoiceMail,
} from '../../src/modules/invoicing/mail/invoice-mailer';

/** Reemplaza a Amazon SES en las pruebas: guarda los correos en memoria. */
export class FakeInvoiceMailer extends InvoiceMailer {
  readonly sent: InvoiceMail[] = [];
  private failing = false;

  failNext(): void {
    this.failing = true;
  }

  reset(): void {
    this.sent.length = 0;
    this.failing = false;
  }

  send(mail: InvoiceMail): Promise<void> {
    if (this.failing) {
      this.failing = false;
      return Promise.reject(new Error('SES caído'));
    }
    this.sent.push(mail);
    return Promise.resolve();
  }
}
