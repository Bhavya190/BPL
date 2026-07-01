import { Decimal } from "@prisma/client/runtime/library";

/**
 * Recursively converts Prisma Decimal objects into standard JS numbers.
 * Next.js cannot serialize Decimal objects when passing from Server Components to Client Components.
 */
export function serializeDecimals<T>(obj: T): any {
  if (obj === null || obj === undefined) {
    return obj;
  }

  // Handle arrays
  if (Array.isArray(obj)) {
    return obj.map(serializeDecimals);
  }

  // Handle Prisma Decimal instances
  if (
    obj instanceof Decimal ||
    (typeof obj === "object" && obj.constructor?.name === "Decimal") ||
    (typeof obj === "object" && typeof (obj as any).toNumber === "function" && typeof (obj as any).toFixed === "function") ||
    (typeof obj === "object" && (obj as any).d && (obj as any).e !== undefined && (obj as any).s !== undefined)
  ) {
    return Number(obj.toString());
  }

  // Handle Dates (preserve them, Next.js handles Date objects)
  if (obj instanceof Date) {
    return obj;
  }

  // Handle standard objects
  if (typeof obj === "object") {
    const result: any = {};
    for (const key of Object.keys(obj)) {
      result[key] = serializeDecimals((obj as any)[key]);
    }
    return result;
  }

  return obj;
}
