import prisma from "../db/prisma";

export async function loadReportData(orderId: string) {
  return await prisma.labOrder.findUnique({
    where: { id: orderId },
    include: {
      patient: true,
      referralDoctor: {
        include: {
          clinic: true,
        }
      },
      clinic: true,
      invoice: true,
      items: {
        include: {
          test: true,
          result: {
            include: {
              enteredBy: true,
              verifiedBy: true,
            }
          }
        },
        orderBy: {
          sortOrder: 'asc'
        }
      }
    }
  });
}

export type ReportDataPayload = Awaited<ReturnType<typeof loadReportData>>;
