import { InvoiceStatus } from "@prisma/client";

export function computeInvoiceTotals(params: {
  subtotal: number;
  discountAmount: number;
  paymentsSum: number;
  isVoid?: boolean;
}): {
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  collectedAmount: number;
  dueAmount: number;
  status: InvoiceStatus;
} {
  const subtotal = Math.max(0, params.subtotal);
  const discountAmount = Math.max(0, params.discountAmount);
  const totalAmount = Math.max(0, subtotal - discountAmount);
  const collectedAmount = Math.max(0, params.paymentsSum);
  const dueAmount = Math.max(0, totalAmount - collectedAmount);

  let status: InvoiceStatus = InvoiceStatus.ISSUED;
  if (params.isVoid) {
    status = InvoiceStatus.VOID;
  } else if (collectedAmount >= totalAmount && totalAmount > 0) {
    status = InvoiceStatus.PAID;
  } else if (collectedAmount > 0) {
    status = InvoiceStatus.PARTIALLY_PAID;
  } else {
    status = InvoiceStatus.ISSUED;
  }

  return {
    subtotal,
    discountAmount,
    totalAmount,
    collectedAmount,
    dueAmount,
    status,
  };
}
