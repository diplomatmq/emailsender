export function calculateInvoiceTotal(items: Array<{ amount: number }>) {
  return items.reduce((sum, item) => sum + item.amount, 0);
}

export function buildInvoiceNumber() {
  return `INV-${Date.now()}`;
}
