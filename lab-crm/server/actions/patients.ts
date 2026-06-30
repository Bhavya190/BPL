"use server";

import prisma from "../../lib/db/prisma";
import { requireAdmin } from "../../lib/auth/require-admin";
import { PatientSchema } from "../../lib/validators/patient";
import { logActivity } from "../../lib/audit/log-activity";
import { ActivityEntityType } from "@prisma/client";
import { revalidatePath } from "next/cache";

export async function createPatient(formData: any) {
  const session = await requireAdmin();
  const validated = PatientSchema.parse(formData);

  // Generate MRN
  const mrn = `MRN-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

  const patient = await prisma.patient.create({
    data: {
      mrn,
      firstName: validated.firstName,
      lastName: validated.lastName,
      phone: validated.phone,
      email: validated.email,
      gender: validated.gender,
      birthDate: validated.birthDate,
      addressLine: validated.addressLine,
      city: validated.city,
      state: validated.state,
      postalCode: validated.postalCode,
      notes: validated.notes,
      referralDoctorId: validated.referralDoctorId,
      clinicId: validated.clinicId,
    },
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.PATIENT,
    entityId: patient.id,
    action: "CREATE",
    after: patient,
  });

  revalidatePath("/patients");
  return patient;
}

export async function updatePatient(id: string, formData: any) {
  const session = await requireAdmin();
  const validated = PatientSchema.parse(formData);

  const before = await prisma.patient.findUnique({ where: { id } });
  if (!before) throw new Error("Patient not found");

  const patient = await prisma.patient.update({
    where: { id },
    data: {
      firstName: validated.firstName,
      lastName: validated.lastName,
      phone: validated.phone,
      email: validated.email,
      gender: validated.gender,
      birthDate: validated.birthDate,
      addressLine: validated.addressLine,
      city: validated.city,
      state: validated.state,
      postalCode: validated.postalCode,
      notes: validated.notes,
      referralDoctorId: validated.referralDoctorId,
      clinicId: validated.clinicId,
    },
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.PATIENT,
    entityId: patient.id,
    action: "UPDATE",
    before,
    after: patient,
  });

  revalidatePath("/patients");
  revalidatePath(`/patients/${id}`);
  return patient;
}

export async function archivePatient(id: string) {
  const session = await requireAdmin();
  const before = await prisma.patient.findUnique({ where: { id } });
  if (!before) throw new Error("Patient not found");

  const patient = await prisma.patient.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.PATIENT,
    entityId: patient.id,
    action: "SOFT_DELETE",
    before,
    after: patient,
  });

  revalidatePath("/patients");
  return patient;
}
