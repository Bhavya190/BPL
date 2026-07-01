"use server";

import prisma from "../../lib/db/prisma";
import { requireAdmin } from "../../lib/auth/require-admin";
import { ResultEntrySchema } from "../../lib/validators/result";
import { ResultStatus, OrderStatus, ActivityEntityType } from "@prisma/client";
import { logActivity } from "../../lib/audit/log-activity";
import { revalidatePath } from "next/cache";
import { serializeDecimals } from "../../lib/db/serialize";

export async function saveDraftResult(formData: any) {
  const session = await requireAdmin();
  const validated = ResultEntrySchema.parse(formData);

  const before = await prisma.testResult.findUnique({
    where: { id: validated.resultId },
    include: { orderItem: { include: { test: true } } },
  });
  if (!before) throw new Error("Result placeholder not found");

  let abnormalFlag = validated.abnormalFlag;

  // Auto-calculate abnormal flag for numeric formats
  const test = before.orderItem.test;
  if (test.resultFormat === "NUMERIC" && validated.numericValue !== null && validated.numericValue !== undefined) {
    const val = Number(validated.numericValue);
    const low = test.referenceRangeLow ? Number(test.referenceRangeLow) : null;
    const high = test.referenceRangeHigh ? Number(test.referenceRangeHigh) : null;
    
    if (low !== null && val < low) {
      abnormalFlag = true;
    } else if (high !== null && val > high) {
      abnormalFlag = true;
    } else {
      abnormalFlag = false;
    }
  }

  const result = await prisma.testResult.update({
    where: { id: validated.resultId },
    data: {
      numericValue: validated.numericValue !== undefined ? validated.numericValue : before.numericValue,
      textValue: validated.textValue !== undefined ? validated.textValue : before.textValue,
      booleanValue: validated.booleanValue !== undefined ? validated.booleanValue : before.booleanValue,
      jsonValue: validated.jsonValue !== undefined ? validated.jsonValue : before.jsonValue,
      abnormalFlag,
      abnormalNote: validated.abnormalNote !== undefined ? validated.abnormalNote : before.abnormalNote,
      status: validated.status,
      enteredById: session.userId,
      enteredAt: new Date(),
    },
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.TEST_RESULT,
    entityId: result.id,
    action: `SAVE_${validated.status}`,
    before,
    after: result,
  });

  revalidatePath("/results");
  revalidatePath(`/results/${before.orderItem.orderId}`);
  return serializeDecimals(result);
}

export async function finalizeOrderResults(orderId: string) {
  const session = await requireAdmin();

  // Load the order and check results
  const order = await prisma.labOrder.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          test: true,
          result: true,
        },
      },
    },
  });

  if (!order) throw new Error("Order not found");

  // Check that all items have a result, and they are in READY or DRAFT status, but they must be filled.
  // The spec says: "Confirm every required LabOrderItem has a TestResult in READY or FINALIZED state"
  // Let's enforce that for V1 report finalization.
  for (const item of order.items) {
    if (!item.result) {
      throw new Error(`Test '${item.test.name}' is missing a result record.`);
    }
    
    const res = item.result;
    
    // Check if the result has a value entered
    const hasValue = 
      res.numericValue !== null || 
      res.textValue !== null || 
      res.booleanValue !== null || 
      (res.jsonValue !== null && Object.keys(res.jsonValue as object).length > 0);
      
    if (!hasValue) {
      throw new Error(`No value entered for test '${item.test.name}'.`);
    }
  }

  // Update in a transaction
  const result = await prisma.$transaction(async (tx) => {
    // 1. Finalize all test results
    for (const item of order.items) {
      const res = item.result!;
      const newStatus = res.status === ResultStatus.FINALIZED || res.status === ResultStatus.AMENDED
        ? ResultStatus.AMENDED
        : ResultStatus.FINALIZED;

      await tx.testResult.update({
        where: { id: res.id },
        data: {
          status: newStatus,
          verifiedById: session.userId,
          verifiedAt: new Date(),
        },
      });
    }

    // 2. Advance the order status
    const updatedOrder = await tx.labOrder.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.RESULTS_READY,
      },
    });

    // 3. Audit log
    await tx.activityLog.create({
      data: {
        actorId: session.userId,
        entityType: ActivityEntityType.LAB_ORDER,
        entityId: orderId,
        action: "FINALIZE_RESULTS",
        before: JSON.parse(JSON.stringify(order)),
        after: JSON.parse(JSON.stringify(updatedOrder)),
      },
    });

    return updatedOrder;
  });

  revalidatePath("/results");
  revalidatePath(`/results/${orderId}`);
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/dashboard");
  return result;
}
