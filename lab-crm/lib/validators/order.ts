import { z } from "zod";
import { PaymentMode } from "@prisma/client";

export const OrderSchema = z.object({
  patientId: z.string().min(1, "Patient is required"),
  referralDoctorId: z.string().optional().nullable(),
  clinicId: z.string().optional().nullable(),
  testIds: z.array(z.string()).min(1, "Select at least one test"),
  clinicalNotes: z.string().optional().nullable(),
  internalNotes: z.string().optional().nullable(),
  discountAmount: z.coerce.number().min(0).default(0),
  initialPayment: z.coerce.number().min(0).default(0),
  paymentMode: z.nativeEnum(PaymentMode).optional().nullable(),
});
