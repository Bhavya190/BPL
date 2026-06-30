import React from "react";
import prisma from "../../../../lib/db/prisma";
import Link from "next/link";
import { StatusBadge } from "../../../../components/ui/StatusBadge";
import { ReportDetailActions } from "./ReportDetailActions";
import { notFound } from "next/navigation";

export const revalidate = 0; // Dynamic server component

interface PageProps {
  params: Promise<{ reportId: string }>;
}

export default async function ReportDetailPage({ params }: PageProps) {
  const { reportId } = await params;

  // Fetch report details
  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: {
      order: {
        include: { patient: true }
      },
      fileAsset: true,
      shareLinks: {
        orderBy: { createdAt: "desc" }
      }
    }
  });

  if (!report) {
    notFound();
  }

  return (
    <div className="space-y-6">
      {/* Header breadcrumb */}
      <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
        <div className="flex items-center gap-2">
          <Link href="/reports" className="hover:text-teal-700">Reports</Link>
          <span>/</span>
          <span className="text-slate-800">Details ({report.reportNumber})</span>
        </div>
        <Link href={`/orders/${report.orderId}`} className="text-teal-700 font-bold hover:underline">
          View Lab Order Details →
        </Link>
      </div>

      {/* Title & Core metadata */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Report {report.reportNumber}</h2>
            <StatusBadge status={report.status} />
          </div>
          <p className="text-sm text-slate-500 font-medium mt-1">
            Patient: <span className="font-semibold text-slate-850">{report.order.patient.firstName} {report.order.patient.lastName}</span>
            {" • "}
            Version: <span className="font-bold text-slate-700">v{report.version}</span>
            {report.generatedAt && ` • Generated on ${new Date(report.generatedAt).toLocaleString()}`}
          </p>
        </div>
      </div>

      {/* Main Grid content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Side: Live PDF Preview Canvas */}
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-lg border border-slate-200 bg-slate-100 overflow-hidden shadow-xs">
            <div className="bg-slate-200 px-4 py-2 border-b border-slate-350 text-slate-700 font-bold text-xxs tracking-wider uppercase">
              Interactive PDF Document Preview Canvas
            </div>
            
            {report.status === "GENERATED" || report.status === "DELIVERED" ? (
              <iframe
                src={`/api/reports/${report.id}/preview`}
                className="w-full h-[calc(100vh-16rem)] min-h-[550px] border-0 bg-white"
                title="Report PDF Preview"
              />
            ) : (
              <div className="flex h-96 flex-col items-center justify-center bg-white p-6 text-center">
                <p className="text-sm font-semibold text-slate-400 italic">
                  Report PDF is in '{report.status}' state and currently unavailable.
                </p>
                {report.failedReason && (
                  <p className="mt-2 text-xxs text-rose-600 bg-rose-50 border border-rose-100 p-2 rounded max-w-md font-mono">
                    {report.failedReason}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Action Trigger Panels & Share Link Manager */}
        <div>
          <ReportDetailActions report={report} />
        </div>
      </div>
    </div>
  );
}
