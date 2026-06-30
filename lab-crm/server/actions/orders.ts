"use server";

import prisma from "../../lib/db/prisma";
import { requireAdmin } from "../../lib/auth/require-admin";
import { OrderSchema } from "../../lib/validators/order";
import { computeInvoiceTotals } from "../../lib/billing/invoice-calculator";
import { logActivity } from "../../lib/audit/log-activity";
import { OrderStatus, SampleStatus, ActivityEntityType, InvoiceStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";

export async function createOrder(formData: any) {
  const session = await requireAdmin();
  const validated = OrderSchema.parse(formData);

  // 1. Fetch tests to get prices
  const tests = await prisma.test.findMany({
    where: { id: { in: validated.testIds } },
  });

  const subtotal = tests.reduce((sum, test) => sum + Number(test.price), 0);
  const discountAmount = validated.discountAmount;
  const totalAmount = Math.max(0, subtotal - discountAmount);
  const initialPayment = validated.initialPayment;

  // Invoice calculations
  const invoiceTotals = computeInvoiceTotals({
    subtotal,
    discountAmount,
    paymentsSum: initialPayment,
  });

  const orderNumber = `ORD-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
  const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

  const result = await prisma.$transaction(async (tx) => {
    // 1. Create order
    const order = await tx.labOrder.create({
      data: {
        orderNumber,
        patientId: validated.patientId,
        referralDoctorId: validated.referralDoctorId || null,
        clinicId: validated.clinicId || null,
        status: OrderStatus.DRAFT,
        sampleStatus: SampleStatus.NOT_COLLECTED,
        clinicalNotes: validated.clinicalNotes || null,
        internalNotes: validated.internalNotes || null,
      },
    });

    // 2. Create order items and test result placeholders
    for (let i = 0; i < tests.length; i++) {
      const test = tests[i];
      const orderItem = await tx.labOrderItem.create({
        data: {
          orderId: order.id,
          testId: test.id,
          priceAtOrder: test.price,
          sortOrder: i,
        },
      });

      // Create TestResult placeholder
      await tx.testResult.create({
        data: {
          orderItemId: orderItem.id,
          formatType: test.resultFormat,
          unit: test.unit || null,
          referenceRangeSnapshot: test.referenceRangeText || null,
          status: "DRAFT",
        },
      });
    }

    // 3. Create invoice
    const invoice = await tx.invoice.create({
      data: {
        invoiceNumber,
        orderId: order.id,
        subtotal: invoiceTotals.subtotal,
        discountAmount: invoiceTotals.discountAmount,
        totalAmount: invoiceTotals.totalAmount,
        collectedAmount: invoiceTotals.collectedAmount,
        dueAmount: invoiceTotals.dueAmount,
        status: invoiceTotals.status,
        issuedAt: new Date(),
      },
    });

    // 4. Create payment if initialPayment > 0
    if (initialPayment > 0) {
      await tx.payment.create({
        data: {
          invoiceId: invoice.id,
          amount: initialPayment,
          mode: validated.paymentMode || "CASH",
          receivedById: session.userId,
          paidAt: new Date(),
        },
      });
    }

    // 5. Audit Log
    await tx.activityLog.create({
      data: {
        actorId: session.userId,
        entityType: ActivityEntityType.LAB_ORDER,
        entityId: order.id,
        action: "CREATE",
        after: JSON.parse(JSON.stringify(order)),
      },
    });

    return order;
  });

  revalidatePath("/orders");
  revalidatePath("/dashboard");
  revalidatePath("/results");
  return result;
}

export async function updateSampleStatus(orderId: string, sampleStatus: SampleStatus) {
  const session = await requireAdmin();
  
  const before = await prisma.labOrder.findUnique({ where: { id: orderId } });
  if (!before) throw new Error("Order not found");

  let orderStatus: OrderStatus = before.status;
  let sampleCollectedAt = before.sampleCollectedAt;

  if (sampleStatus === SampleStatus.COLLECTED) {
    sampleCollectedAt = new Date();
    if (before.status === OrderStatus.DRAFT) {
      orderStatus = OrderStatus.SAMPLE_COLLECTED;
    }
  } else if (sampleStatus === SampleStatus.RECEIVED) {
    if (before.status === OrderStatus.DRAFT || before.status === OrderStatus.SAMPLE_COLLECTED) {
      orderStatus = OrderStatus.IN_PROGRESS;
    }
  }

  const order = await prisma.labOrder.update({
    where: { id: orderId },
    data: {
      sampleStatus,
      status: orderStatus,
      sampleCollectedAt,
    },
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.LAB_ORDER,
    entityId: order.id,
    action: `UPDATE_SAMPLE_${sampleStatus}`,
    before,
    after: order,
  });

  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/dashboard");
  revalidatePath("/results");
  return order;
}

export async function cancelOrder(orderId: string) {
  const session = await requireAdmin();
  
  const before = await prisma.labOrder.findUnique({ 
    where: { id: orderId },
    include: { invoice: true }
  });
  if (!before) throw new Error("Order not found");

  const result = await prisma.$transaction(async (tx) => {
    // Update order status to CANCELLED
    const order = await tx.labOrder.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.CANCELLED,
        cancelledAt: new Date(),
      },
    });

    // Void the invoice if it exists
    if (before.invoice) {
      await tx.invoice.update({
        where: { id: before.invoice.id },
        data: {
          status: InvoiceStatus.VOID,
          dueAmount: 0,
        },
      });
    }

    // Write audit activity
    await tx.activityLog.create({
      data: {
        actorId: session.userId,
        entityType: ActivityEntityType.LAB_ORDER,
        entityId: orderId,
        action: "CANCEL",
        before: JSON.parse(JSON.stringify(before)),
        after: JSON.parse(JSON.stringify(order)),
      },
    });

    return order;
  });

  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/dashboard");
  revalidatePath("/revenue");
  return result;
}
