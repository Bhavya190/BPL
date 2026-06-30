import React from "react";
import prisma from "../../../lib/db/prisma";
import { TestForm } from "./TestForm";
import { Money } from "../../../components/ui/Money";

export const revalidate = 0; // Dynamic server component

export default async function TestsPage() {
  const tests = await prisma.test.findMany({
    where: { deletedAt: null },
    orderBy: { category: "asc" }
  });

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Investigation Catalog</h2>
        <p className="text-sm text-slate-500 font-medium">Manage pathology tests, pricing models, and reference ranges</p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Left Column: List */}
        <div className="xl:col-span-2 space-y-4">
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-xs">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Test Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Sample Type</th>
                  <th className="px-4 py-3">Format</th>
                  <th className="px-4 py-3">Reference Interval</th>
                  <th className="px-4 py-3 text-right">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {tests.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400 italic">
                      No tests registered in catalog.
                    </td>
                  </tr>
                ) : (
                  tests.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-slate-950">
                        {t.code}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">
                        {t.name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                        {t.category}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {t.sampleType}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xxs font-semibold text-slate-600 uppercase">
                          {t.resultFormat}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600 truncate max-w-xs">
                        {t.referenceRangeText || (t.referenceRangeLow !== null && t.referenceRangeHigh !== null
                          ? `${Number(t.referenceRangeLow)} - ${Number(t.referenceRangeHigh)} ${t.unit || ""}`
                          : "-")}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-black text-teal-700">
                        <Money amount={t.price} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Register Test Form */}
        <div>
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-4">
              Add Investigation Test
            </h3>
            <TestForm />
          </div>
        </div>
      </div>
    </div>
  );
}
