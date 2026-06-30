"use strict";
"use client";

import React, { useState, useTransition } from "react";
import { saveDraftResult, finalizeOrderResults } from "../../../../server/actions/results";
import { useRouter } from "next/navigation";
import { ResultStatus } from "@prisma/client";
import { Button } from "../../../../components/ui/Button";

export function ResultEntryForm({ order }: { order: any }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isFinalizing, startFinalizeTransition] = useTransition();

  // Local state for each test result item
  const initialValues: Record<string, any> = {};
  
  order.items.forEach((item: any) => {
    const res = item.result;
    if (res) {
      initialValues[res.id] = {
        numericValue: res.numericValue !== null ? String(res.numericValue) : "",
        textValue: res.textValue || "",
        booleanValue: res.booleanValue !== null ? String(res.booleanValue) : "",
        jsonValue: res.jsonValue ? { ...(res.jsonValue as object) } : {},
        abnormalFlag: res.abnormalFlag || false,
        abnormalNote: res.abnormalNote || "",
        status: res.status
      };
    }
  });

  const [formState, setFormState] = useState<Record<string, any>>(initialValues);
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({});
  const [itemSuccess, setItemSuccess] = useState<Record<string, string>>({});

  const handleInputChange = (resultId: string, field: string, value: any) => {
    setFormState((prev) => ({
      ...prev,
      [resultId]: {
        ...prev[resultId],
        [field]: value
      }
    }));
    // Clear alerts on edit
    setItemErrors((prev) => ({ ...prev, [resultId]: "" }));
    setItemSuccess((prev) => ({ ...prev, [resultId]: "" }));
  };

  const handleJsonFieldChange = (resultId: string, paramName: string, value: string) => {
    setFormState((prev) => {
      const currentJson = prev[resultId].jsonValue || {};
      return {
        ...prev,
        [resultId]: {
          ...prev[resultId],
          jsonValue: {
            ...currentJson,
            [paramName]: value
          }
        }
      };
    });
    setItemErrors((prev) => ({ ...prev, [resultId]: "" }));
    setItemSuccess((prev) => ({ ...prev, [resultId]: "" }));
  };

  const saveResult = async (resultId: string, status: ResultStatus) => {
    const data = formState[resultId];
    setItemErrors((prev) => ({ ...prev, [resultId]: "" }));
    setItemSuccess((prev) => ({ ...prev, [resultId]: "" }));

    startTransition(async () => {
      try {
        await saveDraftResult({
          resultId,
          numericValue: data.numericValue === "" ? null : parseFloat(data.numericValue),
          textValue: data.textValue === "" ? null : data.textValue,
          booleanValue: data.booleanValue === "" ? null : (data.booleanValue === "true"),
          jsonValue: Object.keys(data.jsonValue).length > 0 ? data.jsonValue : null,
          abnormalFlag: data.abnormalFlag,
          abnormalNote: data.abnormalNote || null,
          status
        });
        
        setFormState((prev) => ({
          ...prev,
          [resultId]: {
            ...prev[resultId],
            status
          }
        }));
        
        setItemSuccess((prev) => ({
          ...prev,
          [resultId]: status === ResultStatus.READY ? "Parameters marked READY for review." : "Draft saved successfully."
        }));
        
        router.refresh();
      } catch (err: any) {
        setItemErrors((prev) => ({
          ...prev,
          [resultId]: err.message || "Failed to update test result parameters."
        }));
      }
    });
  };

  const handleFinalizeAll = async () => {
    if (confirm("Confirm Finalization? This will verify all parameters, lock results as FINALIZED, and make the PDF report template available. This action is audited.")) {
      startFinalizeTransition(async () => {
        try {
          await finalizeOrderResults(order.id);
          router.push("/results");
          router.refresh();
        } catch (err: any) {
          alert(err.message || "Failed to finalize order results.");
        }
      });
    }
  };

  const allReady = order.items.every((item: any) => {
    const state = formState[item.result?.id];
    return state && (state.status === "READY" || state.status === "FINALIZED" || state.status === "AMENDED");
  });

  return (
    <div className="space-y-8">
      {/* List of items */}
      <div className="space-y-6">
        {order.items.map((item: any) => {
          const test = item.test;
          const result = item.result;
          if (!result) return null;

          const state = formState[result.id];
          const errorMsg = itemErrors[result.id];
          const successMsg = itemSuccess[result.id];

          return (
            <div key={item.id} className="rounded-lg border border-slate-200 p-4 space-y-4 hover:border-slate-300 transition-colors">
              {/* Item Header */}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-2">
                <div>
                  <span className="font-mono font-bold text-teal-800 text-xs mr-2">[{test.code}]</span>
                  <span className="font-bold text-slate-800 text-sm">{test.name}</span>
                  <p className="text-xxs text-slate-400 mt-0.5">Category: {test.category} | Sample Type: {test.sampleType}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xxs font-semibold text-slate-400">Status:</span>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xxs font-bold ${
                    state.status === "DRAFT"
                      ? "bg-slate-150 text-slate-700 border border-slate-200"
                      : state.status === "READY"
                      ? "bg-teal-50 text-teal-700 border border-teal-200"
                      : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  }`}>
                    {state.status}
                  </span>
                </div>
              </div>

              {/* Error and Success alerts */}
              {errorMsg && (
                <div className="rounded bg-rose-50 border border-rose-200 p-2 text-xxs text-rose-700 font-semibold">
                  {errorMsg}
                </div>
              )}
              {successMsg && (
                <div className="rounded bg-emerald-50 border border-emerald-200 p-2 text-xxs text-emerald-700 font-semibold">
                  {successMsg}
                </div>
              )}

              {/* Form Input Container */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
                {/* Inputs based on Result format */}
                <div className="md:col-span-2 space-y-3">
                  <label className="block font-semibold text-slate-700 uppercase tracking-wide text-xxs mb-1">
                    Value Inputs
                  </label>

                  {result.formatType === "NUMERIC" && (
                    <div className="flex items-center gap-3">
                      <div className="w-1/2">
                        <input
                          type="number"
                          step="any"
                          value={state.numericValue}
                          onChange={(e) => handleInputChange(result.id, "numericValue", e.target.value)}
                          className="w-full rounded border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-teal-500 font-bold"
                          placeholder="Enter numerical value"
                        />
                      </div>
                      <span className="text-slate-550 font-semibold text-xs">{test.unit || ""}</span>
                      <span className="text-xxs text-slate-400 font-medium">
                        (Ref: {test.referenceRangeLow !== null && test.referenceRangeHigh !== null
                          ? `${Number(test.referenceRangeLow)} - ${Number(test.referenceRangeHigh)}`
                          : test.referenceRangeText || "None"})
                      </span>
                    </div>
                  )}

                  {result.formatType === "TEXT" && (
                    <div>
                      <input
                        type="text"
                        value={state.textValue}
                        onChange={(e) => handleInputChange(result.id, "textValue", e.target.value)}
                        className="w-2/3 rounded border border-slate-300 px-3 py-2 text-slate-900 outline-none focus:border-teal-500 font-semibold"
                        placeholder="Enter text result (e.g. Reactive, Negative)"
                      />
                      {test.referenceRangeText && (
                        <p className="text-xxs text-slate-400 mt-1">Normal Ref: {test.referenceRangeText}</p>
                      )}
                    </div>
                  )}

                  {result.formatType === "BOOLEAN" && (
                    <div>
                      <select
                        value={state.booleanValue}
                        onChange={(e) => handleInputChange(result.id, "booleanValue", e.target.value)}
                        className="w-1/2 rounded border border-slate-300 px-3 py-2 bg-white text-slate-900 outline-none focus:border-teal-500 font-bold"
                      >
                        <option value="">-- Select State --</option>
                        <option value="false">Negative / Non-Reactive</option>
                        <option value="true">Positive / Reactive</option>
                      </select>
                      {test.referenceRangeText && (
                        <p className="text-xxs text-slate-400 mt-1">Normal Ref: {test.referenceRangeText}</p>
                      )}
                    </div>
                  )}

                  {result.formatType === "MULTI_FIELD" && (
                    <div className="bg-slate-50 border border-slate-200 rounded p-3 space-y-3">
                      <p className="font-bold text-slate-700 text-xxs border-b border-slate-200 pb-1 mb-1">
                        Nested Parameter Grid
                      </p>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {((test.resultSchema as any)?.fields || []).map((field: any) => (
                          <div key={field.name} className="flex flex-col gap-1">
                            <span className="font-semibold text-slate-600 text-xxs">
                              {field.displayName || field.name} ({field.unit || "-"})
                            </span>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                step="any"
                                value={state.jsonValue[field.name] || ""}
                                onChange={(e) => handleJsonFieldChange(result.id, field.name, e.target.value)}
                                className="w-2/3 rounded border border-slate-300 px-2 py-1 text-slate-900 outline-none focus:border-teal-500 font-bold"
                                placeholder="0.00"
                              />
                              <span className="text-xxs text-slate-400 font-medium whitespace-nowrap">
                                ({field.refLow !== undefined && field.refHigh !== undefined
                                  ? `${field.refLow}-${field.refHigh}`
                                  : "-"})
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Flag / Manual notes & Action triggers */}
                <div className="space-y-3 border-l border-slate-100 pl-4">
                  {/* Manual abnormal flag override for non-numeric/custom cases */}
                  {result.formatType !== "NUMERIC" && result.formatType !== "MULTI_FIELD" && (
                    <label className="flex items-center gap-2 cursor-pointer font-semibold text-rose-700">
                      <input
                        type="checkbox"
                        checked={state.abnormalFlag}
                        onChange={(e) => handleInputChange(result.id, "abnormalFlag", e.target.checked)}
                        className="rounded text-rose-700 focus:ring-rose-500 h-4 w-4"
                      />
                      <span>Mark Abnormal Value</span>
                    </label>
                  )}

                  <div>
                    <label className="block font-semibold text-slate-600 mb-0.5">Abnormal note override</label>
                    <input
                      type="text"
                      value={state.abnormalNote}
                      onChange={(e) => handleInputChange(result.id, "abnormalNote", e.target.value)}
                      className="w-full rounded border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
                      placeholder="e.g. Critical high, repeated check"
                    />
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-slate-100">
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={isPending}
                      onClick={() => saveResult(result.id, ResultStatus.DRAFT)}
                    >
                      Save Draft
                    </Button>
                    <Button
                      variant="teal"
                      size="sm"
                      loading={isPending}
                      onClick={() => saveResult(result.id, ResultStatus.READY)}
                    >
                      Mark Ready
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Finalize bottom block */}
      <div className="border-t border-slate-200 pt-5 flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-500 font-semibold">
            Status: {allReady 
              ? "🟢 All investigations are marked READY. Ready for authorization." 
              : "🟡 Some investigations are still drafts or pending."}
          </p>
        </div>
        
        <Button
          variant="primary"
          size="md"
          loading={isFinalizing}
          disabled={!allReady}
          onClick={handleFinalizeAll}
        >
          {isFinalizing ? "Authorizing Dues..." : "Verify & Finalize Order Results"}
        </Button>
      </div>
    </div>
  );
}
