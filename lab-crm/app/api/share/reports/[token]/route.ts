import { NextRequest, NextResponse } from "next/server";
import prisma from "../../../../../lib/db/prisma";
import { storageService } from "../../../../../lib/storage";
import { createHash } from "crypto";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  // Hash the token to look it up in the database
  const tokenHash = createHash("sha256").update(token).digest("hex");

  const shareLink = await prisma.reportShareLink.findUnique({
    where: { tokenHash },
    include: {
      report: {
        include: {
          fileAsset: true,
          order: true
        }
      }
    }
  });

  // Validation
  if (!shareLink) {
    return new NextResponse("Invalid share link", { status: 404 });
  }

  if (shareLink.revokedAt) {
    return new NextResponse("This share link has been revoked", { status: 410 });
  }

  if (shareLink.expiresAt && new Date(shareLink.expiresAt) < new Date()) {
    return new NextResponse("This share link has expired", { status: 410 });
  }

  const report = shareLink.report;
  if (!report || !report.fileAsset || report.status === "FAILED") {
    return new NextResponse("Report PDF is currently unavailable", { status: 404 });
  }

  try {
    // Increment access statistics
    await prisma.reportShareLink.update({
      where: { id: shareLink.id },
      data: {
        accessCount: { increment: 1 },
        lastAccessedAt: new Date()
      }
    });

    const file = await storageService.getObject(report.fileAsset.storageKey);

    return new NextResponse(new Uint8Array(file.body), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${report.fileAsset.originalName}"`,
        // Prevent caching on shared/public machines for sensitive medical records
        "Cache-Control": "no-cache, no-store, must-revalidate",
        "Pragma": "no-cache",
        "Expires": "0"
      }
    });
  } catch (err: any) {
    console.error("Retrieving shared PDF failed:", err);
    return new NextResponse(`Error retrieving shared report: ${err.message}`, { status: 500 });
  }
}
