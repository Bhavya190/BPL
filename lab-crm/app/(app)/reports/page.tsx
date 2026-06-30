import React from "react";
import prisma from "../../../lib/db/prisma";
import Link from "next/link";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import { ReportTableActions } from "./ReportTableActions";

export const revalidate = 0; // Dynamic server component

export default async function ReportsPage() {
  // 1. Fetch generated reports
  const reports = await prisma.report.findMany({
    include: {
      order: {
        include: { patient: true }
      },
      fileAsset: true,
      shareLinks: {
        where: { revokedAt: null }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  // 2. Fetch orders that are ready but have no report generated yet
  const pendingOrders = await prisma.labOrder.findMany({
    where: {
      status: "RESULTS_READY",
      report: null
    },
    include: {
      patient: true,
      items: { include: { test: true } }
    },
    orderBy: { updatedAt: "desc" }
  });

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Diagnostic Reports</h2>
        <p className="text-sm text-slate-500 font-medium">Generate clinical PDF reports, manage secure shares, and track deliveries</p>
      </div>

      {/* Section 1: Pending Generation Queue */}
      <div className="rounded-lg border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Pending Report Compilation</h3>
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xxs font-bold text-amber-700">{pendingOrders.length}</span>
        </div>
        
        <div className="divide-y divide-slate-100">
          {pendingOrders.length === 0 ? (
            <p className="p-4 text-center text-xs text-slate-400 italic">No reports pending compilation. All testing orders are processed.</p>
          ) : (
            pendingOrders.map((order) => (
              <div key={order.id} className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/50 transition-colors">
                <div>
                  <span className="font-mono text-sm font-bold text-slate-900">{order.orderNumber}</span>
                  <p className="text-xs text-slate-700 font-semibold mt-0.5">
                    Patient: {order.patient.firstName} {order.patient.lastName} ({order.patient.mrn})
                  </p>
                  <p className="text-xxs text-slate-400 mt-1">
                    Tests: {order.items.map((i) => i.test.code).join(", ")}
                  </p>
                </div>
                <div>
                  <ReportTableActions actionType="GENERATE" orderId={order.id} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Section 2: Generated Reports List */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Compiled Reports Registry</h3>
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Report ID</th>
                <th className="px-4 py-3">Order No</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Generated Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">File Version</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {reports.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400 italic">
                    No reports generated yet.
                  </td>
                </tr>
              ) : (
                reports.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-slate-900">
                      {r.reportNumber}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-505 font-medium">
                      {r.order.orderNumber}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">
                      {r.order.patient.firstName} {r.order.patient.lastName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                      {r.generatedAt ? new Date(r.generatedAt).toLocaleString() : "-"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-center sm:text-left">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xxs font-bold text-slate-600">
                        v{r.version}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-bold space-x-2">
                      <Link
                        href={`/reports/${r.id}`}
                        className="text-teal-700 hover:text-teal-900 hover:underline"
                      >
                        Manage Report
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
