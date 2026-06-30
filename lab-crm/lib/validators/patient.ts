import { z } from "zod";
import { Gender } from "@prisma/client";

export const PatientSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z.string().optional().nullable(),
  email: z.string().email("Invalid email").optional().nullable().or(z.literal("")),
  gender: z.nativeEnum(Gender).default(Gender.UNKNOWN),
  birthDate: z.preprocess((val) => {
    if (!val || val === "") return null;
    return new Date(val as string);
  }, z.date().nullable().optional()),
  addressLine: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  postalCode: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  referralDoctorId: z.string().optional().nullable(),
  clinicId: z.string().optional().nullable(),
});
