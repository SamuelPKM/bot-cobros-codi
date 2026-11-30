import { WhatsAppError } from '../../src/modules/whatsapp/errors/whatsapp.error';

/** WhatsApp Cloud API simulado: guarda lo que se mandó a cada número. */
export class FakeWhatsAppClient {
  readonly sent: { to: string; text: string; png?: Buffer }[] = [];
  /** Plantillas que Meta aceptó. */
  readonly templates: {
    to: string;
    name: string;
    language: string;
    bodyParams: string[];
  }[] = [];
  private failing = false;
  private templateFailure: Error | null = null;

  failNext(): void {
    this.failing = true;
  }

  /** La próxima plantilla la rechaza Meta (p. ej. aún no aprobada). */
  rejectNextTemplate(message = 'Template name does not exist'): void {
    this.templateFailure = new WhatsAppError(message, {
      status: 400,
      code: 132001,
    });
  }

  reset(): void {
    this.sent.length = 0;
    this.templates.length = 0;
    this.failing = false;
    this.templateFailure = null;
  }

  sendTemplate(
    to: string,
    name: string,
    language: string,
    bodyParams: string[],
  ): Promise<void> {
    if (this.templateFailure) {
      const error = this.templateFailure;
      this.templateFailure = null;
      return Promise.reject(error);
    }
    this.templates.push({ to, name, language, bodyParams });
    return Promise.resolve();
  }

  /** Textos (o pies de foto) que recibió un número, en orden. */
  textsTo(to: string): string[] {
    return this.sent.filter((m) => m.to === to).map((m) => m.text);
  }

  sendText(to: string, body: string): Promise<void> {
    if (this.failOnce()) return Promise.reject(new Error('WhatsApp caído'));
    this.sent.push({ to, text: body });
    return Promise.resolve();
  }

  sendImage(to: string, png: Buffer, caption?: string): Promise<void> {
    if (this.failOnce()) return Promise.reject(new Error('WhatsApp caído'));
    this.sent.push({ to, text: caption ?? '', png });
    return Promise.resolve();
  }

  private failOnce(): boolean {
    if (!this.failing) return false;
    this.failing = false;
    return true;
  }
}
