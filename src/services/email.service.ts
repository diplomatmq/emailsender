import nodemailer from 'nodemailer';

import { logger } from '../utils/logger';
import { config } from '../config/env';

export class EmailService {
  private readonly transporter: nodemailer.Transporter;
  private readonly serviceLogger = logger.child({ module: 'EmailService' });

  constructor() {
    const transportConfig: nodemailer.TransportOptions = {
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth: {
        user: config.smtp.email,
        pass: config.smtp.password,
      },
    };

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
      from: `"${config.senderName}" <${config.smtp.email}>`,
      to,
      subject: `Invoice #${invoiceNumber}`,
      html: `
        <h1>Hello, ${clientName}!</h1>
        <p>Your invoice #${invoiceNumber} for $${totalAmount.toFixed(2)} is ready.</p>
        <p>The PDF is attached to this message.</p>
      `,
      attachments: [
        {
          filename: `invoice-${invoiceNumber}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf'
        }
      ]
    });

    this.serviceLogger.info({ to, messageId: info.messageId, invoiceNumber }, 'invoice email sent');
  }
}
