"use server";

import prisma from "../../lib/db/prisma";
import { requireAdmin } from "../../lib/auth/require-admin";
import { ClinicSchema } from "../../lib/validators/clinic";
import { logActivity } from "../../lib/audit/log-activity";
import { ActivityEntityType } from "@prisma/client";
import { revalidatePath } from "next/cache";

export async function createClinic(formData: any) {
  const session = await requireAdmin();
  const validated = ClinicSchema.parse(formData);

  const clinic = await prisma.partnerClinic.create({
    data: {
      name: validated.name,
      contactName: validated.contactName,
      phone: validated.phone,
      email: validated.email,
      addressLine: validated.addressLine,
      city: validated.city,
      state: validated.state,
      notes: validated.notes,
    },
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.PARTNER_CLINIC,
    entityId: clinic.id,
    action: "CREATE",
    after: clinic,
  });

  revalidatePath("/clinics");
  return clinic;
}

export async function updateClinic(id: string, formData: any) {
  const session = await requireAdmin();
  const validated = ClinicSchema.parse(formData);

  const before = await prisma.partnerClinic.findUnique({ where: { id } });
  if (!before) throw new Error("Clinic not found");

  const clinic = await prisma.partnerClinic.update({
    where: { id },
    data: {
      name: validated.name,
      contactName: validated.contactName,
      phone: validated.phone,
      email: validated.email,
      addressLine: validated.addressLine,
      city: validated.city,
      state: validated.state,
      notes: validated.notes,
    },
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.PARTNER_CLINIC,
    entityId: clinic.id,
    action: "UPDATE",
    before,
    after: clinic,
  });

  revalidatePath("/clinics");
  revalidatePath(`/clinics/${id}`);
  return clinic;
}

export async function archiveClinic(id: string) {
  const session = await requireAdmin();
  const before = await prisma.partnerClinic.findUnique({ where: { id } });
  if (!before) throw new Error("Clinic not found");

  const clinic = await prisma.partnerClinic.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.PARTNER_CLINIC,
    entityId: clinic.id,
    action: "SOFT_DELETE",
    before,
    after: clinic,
  });

  revalidatePath("/clinics");
  return clinic;
}
