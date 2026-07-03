import { Router } from 'express';

import { createInvoiceController, getInvoiceStatusController } from '../controllers/invoice.controller';

export const invoiceRouter = Router();

/**
 * @openapi
 * /api/invoices:
 *   post:
 *     summary: Create a new invoice
 *     description: Creates an invoice, generates a PDF, and queues it for email delivery
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - items
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: client@example.com
 *               items:
 *                 type: array
 *                 minItems: 1
 *                 items:
 *                   type: object
 *                   required:
 *                     - description
 *                     - amount
 *                   properties:
 *                     description:
 *                       type: string
 *                       example: Web Development Services
 *                     amount:
 *                       type: number
 *                       minimum: 0.01
 *                       example: 1500.00
 *     responses:
 *       202:
 *         description: Invoice queued successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                   example: "123"
 *                 status:
 *                   type: string
 *                   example: queued
 *       400:
 *         description: Invalid request body
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                 details:
 *                   type: object
 *       404:
 *         description: Client not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: Client not found
 */
invoiceRouter.post('/api/invoices', createInvoiceController);

/**
 * @openapi
 * /api/invoices/{id}:
 *   get:
 *     summary: Get invoice status
 *     description: Retrieves the current status and details of an invoice
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Invoice ID
 *         example: 123
 *     responses:
 *       200:
 *         description: Invoice details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                   example: "123"
 *                 invoiceNumber:
 *                   type: string
 *                   example: INV-1234567890
 *                 totalAmount:
 *                   type: string
 *                   example: "1500.00"
 *                 issuedDate:
 *                   type: string
 *                   format: date-time
 *                 status:
 *                   type: string
 *                   enum: [pending, processing, completed, failed]
 *                   example: completed
 *       400:
 *         description: Invalid invoice ID
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: Invalid invoice id
 *       404:
 *         description: Invoice not found
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: Invoice not found
 */
invoiceRouter.get('/api/invoices/:id', getInvoiceStatusController);
