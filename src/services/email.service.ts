import { Resend } from 'resend';

export class EmailService {
  private resend: Resend;
  private fromAddress: string;
  private appDeepLinkScheme: string;

  constructor(apiKey: string, fromAddress: string, appDeepLinkScheme: string) {
    this.resend = new Resend(apiKey);
    this.fromAddress = fromAddress;
    this.appDeepLinkScheme = appDeepLinkScheme;
  }

  async sendVerificationEmail(toEmail: string, name: string | null, rawToken: string) {
    // Deep link directo a la app (ver configuración de Expo Router más abajo).
    // Si el usuario abre esto sin la app instalada, cae a una página web de fallback.
    const verificationUrl = `${this.appDeepLinkScheme}://verify-email?token=${rawToken}`;
    const webFallbackUrl = `https://tuapp.com/verify-email?token=${rawToken}`;

    await this.resend.emails.send({
      from: this.fromAddress,
      to: toEmail,
      subject: 'Verifica tu correo electrónico',
      html: this.buildVerificationTemplate(name, verificationUrl, webFallbackUrl),
    });
  }

  private buildVerificationTemplate(name: string | null, deepLink: string, webFallback: string): string {
    const greeting = name ? `Hola ${name},` : 'Hola,';

    return `
      <div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #1A1A1A;">${greeting}</h2>
        <p style="color: #6B7280; line-height: 1.5;">
          Confirma tu correo para empezar a usar la app. Este enlace expira en 24 horas.
        </p>
        <a href="${webFallback}"
           style="display: inline-block; background: #4F46E5; color: white; padding: 12px 24px;
                  border-radius: 8px; text-decoration: none; margin-top: 16px;">
          Verificar correo
        </a>
        <p style="color: #9CA3AF; font-size: 12px; margin-top: 24px;">
          Si no creaste esta cuenta, ignora este correo.
        </p>
      </div>
    `;
  }
}