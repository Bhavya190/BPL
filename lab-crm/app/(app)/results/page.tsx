import React from "react";
import prisma from "../../../lib/db/prisma";
import Link from "next/link";
import { StatusBadge } from "../../../components/ui/StatusBadge";

export const revalidate = 0; // Dynamic server component

export default async function ResultsWorklistPage() {
  const orders = await prisma.labOrder.findMany({
    where: {
      status: { in: ["SAMPLE_COLLECTED", "IN_PROGRESS", "RESULTS_READY"] }
    },
    include: {
      patient: true,
      referralDoctor: true,
      items: {
        include: {
          test: true,
          result: true,
        }
      }
    },
    orderBy: { createdAt: "asc" } // FIFO order
  });

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Results Worklist</h2>
        <p className="text-sm text-slate-500 font-medium">Record and verify diagnostic test parameters</p>
      </div>

      {/* Grouped Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-xs">
        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
          <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3">Order Number</th>
              <th className="px-4 py-3">Order Date</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Investigations</th>
              <th className="px-4 py-3 text-center">Status Completed</th>
              <th className="px-4 py-3">Order Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400 italic">
                  No active orders in testing queue.
                </td>
              </tr>
            ) : (
              orders.map((o) => {
                const totalTests = o.items.length;
                const completedTests = o.items.filter(
                  (i) => i.result && (i.result.status === "READY" || i.result.status === "FINALIZED" || i.result.status === "AMENDED")
                ).length;

                return (
                  <tr key={o.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-slate-900">
                      {o.orderNumber}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500 font-medium">
                      {new Date(o.createdAt).toLocaleDateString()}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="font-semibold text-slate-800">
                        {o.patient.firstName} {o.patient.lastName}
                      </div>
                      <div className="text-xxs text-slate-400 font-mono mt-0.5">{o.patient.mrn}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-655 font-semibold">
                      {o.items.map((i) => i.test.code).join(", ")}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-center">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xxs font-bold ${
                        completedTests === totalTests
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}>
                        {completedTests} / {totalTests} Done
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <Link
                        href={`/results/${o.id}`}
                        className="inline-flex items-center justify-center rounded bg-teal-700 px-3 py-1.5 font-bold text-white hover:bg-teal-800 shadow-sm cursor-pointer"
                      >
                        Enter Results
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
