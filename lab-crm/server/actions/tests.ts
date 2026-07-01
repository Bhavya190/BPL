"use server";

import prisma from "../../lib/db/prisma";
import { requireAdmin } from "../../lib/auth/require-admin";
import { TestSchema } from "../../lib/validators/test";
import { logActivity } from "../../lib/audit/log-activity";
import { ActivityEntityType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { serializeDecimals } from "../../lib/db/serialize";

export async function createTest(formData: any) {
  const session = await requireAdmin();
  const validated = TestSchema.parse(formData);

  const test = await prisma.test.create({
    data: {
      code: validated.code,
      name: validated.name,
      category: validated.category,
      sampleType: validated.sampleType,
      price: validated.price,
      turnaroundHours: validated.turnaroundHours,
      resultFormat: validated.resultFormat,
      unit: validated.unit,
      referenceRangeLow: validated.referenceRangeLow,
      referenceRangeHigh: validated.referenceRangeHigh,
      referenceRangeText: validated.referenceRangeText,
      resultSchema: validated.resultSchema || undefined,
    },
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.TEST,
    entityId: test.id,
    action: "CREATE",
    after: test,
  });

  revalidatePath("/tests");
  return serializeDecimals(test);
}

export async function updateTest(id: string, formData: any) {
  const session = await requireAdmin();
  const validated = TestSchema.parse(formData);

  const before = await prisma.test.findUnique({ where: { id } });
  if (!before) throw new Error("Test not found");

  const test = await prisma.test.update({
    where: { id },
    data: {
      code: validated.code,
      name: validated.name,
      category: validated.category,
      sampleType: validated.sampleType,
      price: validated.price,
      turnaroundHours: validated.turnaroundHours,
      resultFormat: validated.resultFormat,
      unit: validated.unit,
      referenceRangeLow: validated.referenceRangeLow,
      referenceRangeHigh: validated.referenceRangeHigh,
      referenceRangeText: validated.referenceRangeText,
      resultSchema: validated.resultSchema || undefined,
    },
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.TEST,
    entityId: test.id,
    action: "UPDATE",
    before,
    after: test,
  });

  revalidatePath("/tests");
  revalidatePath(`/tests/${id}`);
  return serializeDecimals(test);
}

export async function archiveTest(id: string) {
  const session = await requireAdmin();
  const before = await prisma.test.findUnique({ where: { id } });
  if (!before) throw new Error("Test not found");

  const test = await prisma.test.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.TEST,
    entityId: test.id,
    action: "SOFT_DELETE",
    before,
    after: test,
  });

  revalidatePath("/tests");
  return serializeDecimals(test);
}
