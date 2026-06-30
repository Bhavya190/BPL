import { z } from "zod";
import { PaymentMode } from "@prisma/client";

export const PaymentSchema = z.object({
  invoiceId: z.string().min(1, "Invoice ID is required"),
  amount: z.coerce.number().positive("Payment amount must be greater than zero"),
  mode: z.nativeEnum(PaymentMode),
  reference: z.string().optional().nullable(),
  note: z.string().optional().nullable(),
});
