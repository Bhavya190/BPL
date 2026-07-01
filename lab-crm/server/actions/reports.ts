"use server";

import prisma from "../../lib/db/prisma";
import { requireAdmin } from "../../lib/auth/require-admin";
import { loadReportData } from "../../lib/pdf/report-data";
import { generateReportPdf } from "../../lib/pdf/generate-report-pdf";
import { storageService } from "../../lib/storage";
import { getReportStorageKey } from "../../lib/storage/keys";
import { getSettings } from "../../lib/settings/store";
import { logActivity } from "../../lib/audit/log-activity";
import { OrderStatus, ReportStatus, ResultStatus, ActivityEntityType, FileAssetKind } from "@prisma/client";
import { createHash, randomBytes } from "crypto";
import { revalidatePath } from "next/cache";

export async function generateReport(orderId: string) {
  const session = await requireAdmin();

  // 1. Load data
  const data = await loadReportData(orderId);
  if (!data) throw new Error("Order not found");

  // 2. Check all results entered
  for (const item of data.items) {
    if (!item.result || item.result.status === ResultStatus.DRAFT) {
      throw new Error(`Cannot generate report. Test '${item.test.name}' result is still draft or missing.`);
    }
  }

  // Check if report row exists to increment version
  const existingReport = await prisma.report.findUnique({
    where: { orderId }
  });

  const nextVersion = existingReport ? existingReport.version + 1 : 1;
  const reportNumber = existingReport ? existingReport.reportNumber : `REP-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

  // Step 4. Start first DB Transaction: Create/Update report status = GENERATING and freeze results to FINALIZED
  await prisma.$transaction(async (tx) => {
    // Upsert Report
    await tx.report.upsert({
      where: { orderId },
      create: {
        reportNumber,
        orderId,
        status: ReportStatus.GENERATING,
        version: nextVersion,
      },
      update: {
        status: ReportStatus.GENERATING,
        version: nextVersion,
      }
    });

    // Freeze results
    for (const item of data.items) {
      await tx.testResult.update({
        where: { id: item.result!.id },
        data: { status: ResultStatus.FINALIZED }
      });
    }

    // Update order status if not already RESULTS_READY
    if (data.status !== OrderStatus.RESULTS_READY && data.status !== OrderStatus.REPORT_GENERATED) {
      await tx.labOrder.update({
        where: { id: orderId },
        data: { status: OrderStatus.RESULTS_READY }
      });
    }

    // Audit log
    await tx.activityLog.create({
      data: {
        actorId: session.userId,
        entityType: ActivityEntityType.REPORT,
        entityId: orderId,
        action: "START_GENERATION",
        metadata: { version: nextVersion }
      }
    });
  });

  // Re-load the data (which now has results marked as FINALIZED) for PDF generation
  const finalizedData = await loadReportData(orderId);
  if (!finalizedData) throw new Error("Failed to load finalized data for PDF generation");

  const settings = getSettings();
  let pdfBuffer: Buffer;

  try {
    // Step 5. Generate PDF
    pdfBuffer = await generateReportPdf(finalizedData, settings.labProfile);
  } catch (err: any) {
    await prisma.report.update({
      where: { orderId },
      data: { status: ReportStatus.FAILED, failedReason: `PDF compilation failed: ${err.message}` }
    });
    throw err;
  }

  // Step 6. Build deterministic key
  const storageKey = getReportStorageKey(data.orderNumber, nextVersion);
  let storedFile;

  try {
    // Step 7. Upload to object storage
    storedFile = await storageService.putObject({
      key: storageKey,
      body: pdfBuffer,
      contentType: "application/pdf",
      originalName: `${data.orderNumber}-report-v${nextVersion}.pdf`
    });
  } catch (err: any) {
    await prisma.report.update({
      where: { orderId },
      data: { status: ReportStatus.FAILED, failedReason: `Storage upload failed: ${err.message}` }
    });
    throw err;
  }

  try {
    // Step 9. Start second DB transaction: Create FileAsset, link to Report, and set Order to REPORT_GENERATED
    const updatedReport = await prisma.$transaction(async (tx) => {
      // Create File Asset
      const asset = await tx.fileAsset.create({
        data: {
          kind: FileAssetKind.REPORT_PDF,
          provider: storedFile.provider,
          bucket: storedFile.bucket,
          storageKey: storedFile.key,
          originalName: `${data.orderNumber}-report-v${nextVersion}.pdf`,
          mimeType: "application/pdf",
          sizeBytes: storedFile.sizeBytes,
          checksum: storedFile.checksum,
        }
      });

      // Update Report row
      const rep = await tx.report.update({
        where: { orderId },
        data: {
          fileAssetId: asset.id,
          status: ReportStatus.GENERATED,
          generatedById: session.userId,
          generatedAt: new Date(),
          checksum: storedFile.checksum,
        }
      });

      // Update Order Status
      await tx.labOrder.update({
        where: { id: orderId },
        data: { status: OrderStatus.REPORT_GENERATED }
      });

      // Audit Log
      await tx.activityLog.create({
        data: {
          actorId: session.userId,
          entityType: ActivityEntityType.REPORT,
          entityId: rep.id,
          action: "GENERATE",
          metadata: { fileAssetId: asset.id, size: storedFile.sizeBytes, version: nextVersion }
        }
      });

      return rep;
    });

    revalidatePath("/reports");
    revalidatePath(`/reports/${updatedReport.id}`);
    revalidatePath("/orders");
    revalidatePath(`/orders/${orderId}`);
    revalidatePath("/dashboard");
    return updatedReport;

  } catch (dbErr: any) {
    // COMPENSATION CLEANUP: Delete the uploaded PDF from storage if DB update failed
    console.error("DB link failed, executing storage compensation delete for", storageKey);
    try {
      await storageService.deleteObject(storageKey);
    } catch (cleanupErr) {
      console.error("Storage cleanup failed:", cleanupErr);
    }

    await prisma.report.update({
      where: { orderId },
      data: { status: ReportStatus.FAILED, failedReason: `Database linking failed: ${dbErr.message}` }
    });

    throw dbErr;
  }
}

export async function createShareLink(reportId: string, expiresDays = 7) {
  const session = await requireAdmin();

  // Create random token
  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const tokenPreview = `${token.slice(0, 8)}...`;
  
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + expiresDays);

  const shareLink = await prisma.reportShareLink.create({
    data: {
      reportId,
      tokenHash,
      tokenPreview,
      expiresAt,
      createdById: session.userId
    }
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.REPORT,
    entityId: reportId,
    action: "CREATE_SHARE_LINK",
    metadata: { shareLinkId: shareLink.id, expiresAt }
  });

  revalidatePath("/reports");
  revalidatePath(`/reports/${reportId}`);
  
  return {
    ...shareLink,
    rawToken: token // Only return the raw token once so the UI can construct the URL
  };
}

export async function revokeShareLink(shareLinkId: string) {
  const session = await requireAdmin();

  const shareLink = await prisma.reportShareLink.update({
    where: { id: shareLinkId },
    data: { revokedAt: new Date() }
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.REPORT,
    entityId: shareLink.reportId,
    action: "REVOKE_SHARE_LINK",
    metadata: { shareLinkId }
  });

  revalidatePath("/reports");
  revalidatePath(`/reports/${shareLink.reportId}`);
  
  return shareLink;
}

export async function markReportDelivered(reportId: string) {
  const session = await requireAdmin();

  const report = await prisma.report.update({
    where: { id: reportId },
    data: { deliveredAt: new Date(), status: ReportStatus.DELIVERED }
  });

  // Also advance order status to DELIVERED
  await prisma.labOrder.update({
    where: { id: report.orderId },
    data: { status: OrderStatus.DELIVERED }
  });

  await logActivity({
    actorId: session.userId,
    entityType: ActivityEntityType.REPORT,
    entityId: reportId,
    action: "MARK_DELIVERED"
  });

  revalidatePath("/reports");
  revalidatePath(`/reports/${reportId}`);
  revalidatePath("/orders");
  revalidatePath(`/orders/${report.orderId}`);
  revalidatePath("/dashboard");
  
  return report;
}

export async function deleteReport(reportId: string) {
  const session = await requireAdmin();

  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: { fileAsset: true }
  });

  if (!report) throw new Error("Report not found");

  const storageKey = report.fileAsset?.storageKey;

  await prisma.$transaction(async (tx) => {
    // 1. Delete report (cascade will delete share links)
    await tx.report.delete({
      where: { id: reportId }
    });

    // 2. Delete file asset if it exists
    if (report.fileAssetId) {
      await tx.fileAsset.delete({
        where: { id: report.fileAssetId }
      });
    }

    // 3. Revert order status to RESULTS_READY
    await tx.labOrder.update({
      where: { id: report.orderId },
      data: { status: OrderStatus.RESULTS_READY }
    });

    // 4. Log activity
    await tx.activityLog.create({
      data: {
        actorId: session.userId,
        entityType: ActivityEntityType.REPORT,
        entityId: reportId,
        action: "DELETE",
        metadata: { reportNumber: report.reportNumber }
      }
    });
  });

  // 5. Delete file from object storage (best effort)
  if (storageKey) {
    try {
      await storageService.deleteObject(storageKey);
    } catch (err) {
      console.error("Failed to delete report file from storage:", err);
    }
  }

  revalidatePath("/reports");
  revalidatePath(`/orders/${report.orderId}`);
  revalidatePath("/dashboard");
}

