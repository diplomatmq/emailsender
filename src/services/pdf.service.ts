import ejs from 'ejs';
import fs from 'node:fs/promises';
import path from 'node:path';
import htmlPdfNode from 'html-pdf-node';

import { logger } from '../utils/logger';

export type InvoicePdfData = {
  invoiceNumber: string;
  issuedDate: string;
  total: number;
  items: Array<{ description: string; amount: number }>;
  client: {
    firstName: string;
    lastName: string;
    email: string;
    company: {
      name: string;
      address: string;
    };
  };
  sender: {
    name: string;
    address: string;
    email: string;
  };
};

export type PdfGenerationSuccess = {
  success: true;
  buffer: Buffer;
};

export type PdfGenerationFailure = {
  success: false;
  error: {
    code: 'PDF_GEN_FAILED';
    message: string;
  };
};

export type PdfGenerationResult = PdfGenerationSuccess | PdfGenerationFailure;

export class PDFService {
  private readonly templatePath = path.resolve(process.cwd(), 'src/templates/invoice.ejs');
  private readonly serviceLogger = logger.child({ module: 'PDFService' });

  async generateInvoiceHtml(data: InvoicePdfData) {
    this.serviceLogger.info({ invoiceNumber: data.invoiceNumber }, 'rendering invoice html');
    const template = await fs.readFile(this.templatePath, 'utf-8');
    return ejs.render(template, data);
  }

  async generatePdf(data: InvoicePdfData): Promise<PdfGenerationResult> {
    try {
      const html = await this.generateInvoiceHtml(data);
      const buffer = await htmlPdfNode.generatePdf({ content: html }, { format: 'A4' });

      this.serviceLogger.info({ invoiceNumber: data.invoiceNumber }, 'invoice pdf generated');

      return {
        success: true,
        buffer
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown PDF generation error';

      this.serviceLogger.error({ error, invoiceNumber: data.invoiceNumber }, 'invoice pdf generation failed');

      return {
        success: false,
        error: {
          code: 'PDF_GEN_FAILED',
          message
        }
      };
    }
  }
}
