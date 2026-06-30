import { NextRequest, NextResponse } from "next/server";
import { getSession } from "../../../../../lib/auth/session";
import prisma from "../../../../../lib/db/prisma";
import { storageService } from "../../../../../lib/storage";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ reportId: string }> }
) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { reportId } = await params;

  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: { fileAsset: true },
  });

  if (!report || !report.fileAsset) {
    return new NextResponse("Report or associated File Asset not found", { status: 404 });
  }

  try {
    const file = await storageService.getObject(report.fileAsset.storageKey);
    return new NextResponse(new Uint8Array(file.body), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${report.fileAsset.originalName}"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (err: any) {
    console.error("Retrieving download failed:", err);
    return new NextResponse(`Error retrieving report PDF: ${err.message}`, { status: 500 });
  }
}
