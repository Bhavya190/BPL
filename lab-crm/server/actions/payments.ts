"use server";

import prisma from "../../lib/db/prisma";
import { requireAdmin } from "../../lib/auth/require-admin";
import { PaymentSchema } from "../../lib/validators/payment";
import { computeInvoiceTotals } from "../../lib/billing/invoice-calculator";
import { ActivityEntityType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { serializeDecimals } from "../../lib/db/serialize";

export async function recordPayment(formData: any) {
  const session = await requireAdmin();
  const validated = PaymentSchema.parse(formData);

  const result = await prisma.$transaction(async (tx) => {
    // 1. Fetch invoice and existing payments
    const invoice = await tx.invoice.findUnique({
      where: { id: validated.invoiceId },
      include: { payments: true, order: true },
    });
    if (!invoice) throw new Error("Invoice not found");

    const existingPaymentsSum = invoice.payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const newPaymentsSum = existingPaymentsSum + validated.amount;

    // 2. Recompute totals
    const totals = computeInvoiceTotals({
      subtotal: Number(invoice.subtotal),
      discountAmount: Number(invoice.discountAmount),
      paymentsSum: newPaymentsSum,
    });

    // Prevent payment over-collection
    if (validated.amount > Number(invoice.dueAmount)) {
      throw new Error(`Payment amount (${validated.amount}) exceeds due amount (${invoice.dueAmount}).`);
    }

    // 3. Create payment record
    const payment = await tx.payment.create({
      data: {
        invoiceId: validated.invoiceId,
        amount: validated.amount,
        mode: validated.mode,
        reference: validated.reference || null,
        note: validated.note || null,
        receivedById: session.userId,
        paidAt: new Date(),
      },
    });

    // 4. Update invoice
    const updatedInvoice = await tx.invoice.update({
      where: { id: validated.invoiceId },
      data: {
        collectedAmount: totals.collectedAmount,
        dueAmount: totals.dueAmount,
        status: totals.status,
      },
    });

    // 5. Audit log
    await tx.activityLog.create({
      data: {
        actorId: session.userId,
        entityType: ActivityEntityType.PAYMENT,
        entityId: payment.id,
        action: "RECORD",
        metadata: { invoiceId: invoice.id, amount: validated.amount, newDue: totals.dueAmount }
      },
    });

    return payment;
  });

  revalidatePath("/revenue");
  revalidatePath("/orders");
  revalidatePath(`/orders/${result.invoiceId}`);
  revalidatePath("/dashboard");
  return serializeDecimals(result);
}
