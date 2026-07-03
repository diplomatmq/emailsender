import nodemailer from 'nodemailer';

import { logger } from '../utils/logger';

export class EmailService {
  private readonly transporter: nodemailer.Transporter;
  private readonly serviceLogger = logger.child({ module: 'EmailService' });

  constructor() {
    const transportConfig: any = {
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === 'true'
    };

    if (process.env.SMTP_EMAIL && process.env.SMTP_PASSWORD) {
      transportConfig.auth = {
        user: process.env.SMTP_EMAIL,
        pass: process.env.SMTP_PASSWORD
      };
    }

    this.transporter = nodemailer.createTransport(transportConfig);
  }

  async sendInvoiceEmail(
    to: string,
    pdfBuffer: Buffer,
    invoiceNumber: string,
    clientName: string,
    totalAmount: number
  ) {
    this.serviceLogger.info({ to, invoiceNumber }, 'sending invoice email');

    const info = await this.transporter.sendMail({
      from: `"Brick and Willow Design" <${process.env.SMTP_EMAIL}>`,
      to,
      subject: `Invoice #${invoiceNumber}`,
      html: `
        <h1>Hello, ${clientName}!</h1>
        <p>Your invoice #${invoiceNumber} for $${totalAmount.toFixed(2)} is ready.</p>
        <p>The PDF is attached to this message.</p>
      `,
      attachments: [
        {
          content: pdfBuffer,
          contentType: 'application/pdf'
        }
      ]
    });

    this.serviceLogger.info({ to, messageId: info.messageId, invoiceNumber }, 'invoice email sent');
  }
}
