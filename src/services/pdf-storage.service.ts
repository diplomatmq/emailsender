import fs from 'node:fs/promises';
import path from 'node:path';

import { logger } from '../utils/logger';

export class PDFStorageService {
  private readonly storageLogger = logger.child({ module: 'PDFStorageService' });
  private readonly storagePath: string;

  constructor() {
    this.storagePath = process.env.PDF_STORAGE_PATH ?? path.join(process.cwd(), 'invoices');
  }

  async ensureStorageDirectory() {
    try {
      await fs.access(this.storagePath);
    } catch {
      await fs.mkdir(this.storagePath, { recursive: true });
      this.storageLogger.info({ path: this.storagePath }, 'created pdf storage directory');
    }
  }

  generateFileName(date: Date, firstName: string, lastName: string, invoiceNumber: string): string {
    const dateStr = date.toISOString().slice(0, 10);
    const sanitizedFirstName = firstName.replace(/[^a-zA-Zа-яА-ЯёЁ0-9]/g, '_');
    const sanitizedLastName = lastName.replace(/[^a-zA-Zа-яА-ЯёЁ0-9]/g, '_');
    return `${dateStr}_${sanitizedLastName}_${sanitizedFirstName}_${invoiceNumber}.pdf`;
  }

  async savePDF(
    pdfBuffer: Buffer,
    firstName: string,
    lastName: string,
    invoiceNumber: string
  ): Promise<string> {
    await this.ensureStorageDirectory();

    const fileName = this.generateFileName(new Date(), firstName, lastName, invoiceNumber);
    const filePath = path.join(this.storagePath, fileName);

    await fs.writeFile(filePath, pdfBuffer);

    this.storageLogger.info({ filePath, fileName }, 'pdf saved to storage');

    return filePath;
  }
}
