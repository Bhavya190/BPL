import { z } from "zod";
import { ResultFormatType } from "@prisma/client";

export const TestSchema = z.object({
  code: z.string().min(1, "Test code is required"),
  name: z.string().min(1, "Test name is required"),
  category: z.string().min(1, "Category is required"),
  sampleType: z.string().min(1, "Sample type is required"),
  price: z.coerce.number().min(0, "Price must be non-negative"),
  turnaroundHours: z.coerce.number().int().optional().nullable(),
  resultFormat: z.nativeEnum(ResultFormatType),
  unit: z.string().optional().nullable(),
  referenceRangeLow: z.coerce.number().optional().nullable(),
  referenceRangeHigh: z.coerce.number().optional().nullable(),
  referenceRangeText: z.string().optional().nullable(),
  resultSchema: z.any().optional().nullable(),
});
