import { z } from "zod";

export const DoctorSchema = z.object({
  name: z.string().min(1, "Name is required"),
  specialty: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().email("Invalid email").optional().nullable().or(z.literal("")),
  clinicId: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});
