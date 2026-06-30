import { z } from "zod";
import { ResultStatus } from "@prisma/client";

export const ResultEntrySchema = z.object({
  resultId: z.string().min(1),
  numericValue: z.coerce.number().optional().nullable(),
  textValue: z.string().optional().nullable(),
  booleanValue: z.preprocess((val) => {
    if (typeof val === "string") {
      if (val.toLowerCase() === "true") return true;
      if (val.toLowerCase() === "false") return false;
    }
    return val;
  }, z.boolean().optional().nullable()),
  jsonValue: z.any().optional().nullable(),
  abnormalFlag: z.boolean().default(false),
  abnormalNote: z.string().optional().nullable(),
  status: z.nativeEnum(ResultStatus).default(ResultStatus.DRAFT),
});

export const FinalizeResultsSchema = z.object({
  orderId: z.string().min(1),
});
