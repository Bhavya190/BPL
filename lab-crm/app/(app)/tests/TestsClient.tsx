"use client";

import React, { useState, useTransition } from "react";
import { TestForm } from "./TestForm";
import { Money } from "../../../components/ui/Money";
import { archiveTest } from "../../../server/actions/tests";

export function TestsClient({ tests }: { tests: any[] }) {
  const [editingTest, setEditingTest] = useState<any | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleArchive = (id: string, name: string) => {
    if (confirm(`Are you sure you want to archive test "${name}"? Existing orders referencing this test will remain, but it will be hidden from new order creation.`)) {
      startTransition(async () => {
        try {
          await archiveTest(id);
          if (editingTest?.id === id) {
            setEditingTest(null);
          }
        } catch (err: any) {
          alert(err.message || "Failed to archive test");
        }
      });
    }
  };

  return (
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
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {tests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-sm text-slate-400 italic">
                    No tests registered in catalog.
                  </td>
                </tr>
              ) : (
                tests.map((t) => {
                  const isCurrentEditing = editingTest?.id === t.id;
                  return (
                    <tr 
                      key={t.id} 
                      className={`transition-colors hover:bg-slate-50/50 ${
                        isCurrentEditing ? "bg-teal-50/30" : ""
                      }`}
                    >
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
                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold space-x-2">
                        <button
                          onClick={() => setEditingTest(t)}
                          className="text-teal-700 hover:text-teal-900 hover:underline cursor-pointer disabled:opacity-50"
                          disabled={isPending}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleArchive(t.id, t.name)}
                          className="text-rose-600 hover:text-rose-800 hover:underline cursor-pointer disabled:opacity-50"
                          disabled={isPending}
                        >
                          Archive
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right Column: Add/Edit Test Form */}
      <div>
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-4">
            {editingTest ? "Edit Investigation Test" : "Add Investigation Test"}
          </h3>
          <TestForm 
            initialData={editingTest} 
            onCancel={() => setEditingTest(null)} 
          />
        </div>
      </div>
    </div>
  );
}
