declare module 'html-pdf-node' {
  export type HtmlPdfNodeOptions = {
    format?: string;
  };

  export function generatePdf(file: { content: string }, options?: HtmlPdfNodeOptions): Promise<Buffer>;

  const htmlPdfNode: {
    generatePdf: typeof generatePdf;
  };

  export default htmlPdfNode;
}
