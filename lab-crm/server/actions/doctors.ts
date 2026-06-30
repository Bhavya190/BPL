"use server";

import prisma from "../../lib/db/prisma";
import { requireAdmin } from "../../lib/auth/require-admin";
import { DoctorSchema } from "../../lib/validators/doctor";
import { logActivity } from "../../lib/audit/log-activity";
import { ActivityEntityType } from "@prisma/client";
import { revalidatePath } from "next/cache";

export async function createDoctor(formData: any) {
  const session = await requireAdmin();
  const validated = DoctorSchema.parse(formData);

  const doctor = await prisma.referralDoctor.create({
    data: {
      name: validated.name,
      specialty: validated.specialty,
      phone: validated.phone,
      email: validated.email,
      clinicId: validated.clinicId,
      notes: validated.notes,
    },
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.REFERRAL_DOCTOR,
    entityId: doctor.id,
    action: "CREATE",
    after: doctor,
  });

  revalidatePath("/doctors");
  return doctor;
}

export async function updateDoctor(id: string, formData: any) {
  const session = await requireAdmin();
  const validated = DoctorSchema.parse(formData);

  const before = await prisma.referralDoctor.findUnique({ where: { id } });
  if (!before) throw new Error("Doctor not found");

  const doctor = await prisma.referralDoctor.update({
    where: { id },
    data: {
      name: validated.name,
      specialty: validated.specialty,
      phone: validated.phone,
      email: validated.email,
      clinicId: validated.clinicId,
      notes: validated.notes,
    },
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.REFERRAL_DOCTOR,
    entityId: doctor.id,
    action: "UPDATE",
    before,
    after: doctor,
  });

  revalidatePath("/doctors");
  revalidatePath(`/doctors/${id}`);
  return doctor;
}

export async function archiveDoctor(id: string) {
  const session = await requireAdmin();
  const before = await prisma.referralDoctor.findUnique({ where: { id } });
  if (!before) throw new Error("Doctor not found");

  const doctor = await prisma.referralDoctor.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.REFERRAL_DOCTOR,
    entityId: doctor.id,
    action: "SOFT_DELETE",
    before,
    after: doctor,
  });

  revalidatePath("/doctors");
  return doctor;
}
