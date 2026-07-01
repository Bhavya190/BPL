"use client";

import React, { useState, useEffect, useTransition } from "react";
import { createTest, updateTest } from "../../../server/actions/tests";
import { ResultFormatType } from "@prisma/client";

export function TestForm({ initialData, onCancel }: { initialData?: any; onCancel?: () => void }) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Biochemistry");
  const [sampleType, setSampleType] = useState("Serum");
  const [price, setPrice] = useState("");
  const [turnaroundHours, setTurnaroundHours] = useState("24");
  const [resultFormat, setResultFormat] = useState<ResultFormatType>(ResultFormatType.NUMERIC);
  const [unit, setUnit] = useState("");
  const [referenceRangeLow, setReferenceRangeLow] = useState("");
  const [referenceRangeHigh, setReferenceRangeHigh] = useState("");
  const [referenceRangeText, setReferenceRangeText] = useState("");
  const [schemaText, setSchemaText] = useState(""); // JSON schema string for MULTI_FIELD

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setCode(initialData?.code || "");
    setName(initialData?.name || "");
    setCategory(initialData?.category || "Biochemistry");
    setSampleType(initialData?.sampleType || "Serum");
    setPrice(initialData?.price !== undefined ? String(initialData.price) : "");
    setTurnaroundHours(initialData?.turnaroundHours !== undefined ? String(initialData.turnaroundHours) : "24");
    setResultFormat(initialData?.resultFormat || ResultFormatType.NUMERIC);
    setUnit(initialData?.unit || "");
    setReferenceRangeLow(initialData?.referenceRangeLow !== null && initialData?.referenceRangeLow !== undefined ? String(initialData.referenceRangeLow) : "");
    setReferenceRangeHigh(initialData?.referenceRangeHigh !== null && initialData?.referenceRangeHigh !== undefined ? String(initialData.referenceRangeHigh) : "");
    setReferenceRangeText(initialData?.referenceRangeText || "");
    setSchemaText(initialData?.resultSchema ? JSON.stringify(initialData.resultSchema, null, 2) : "");
    setError(null);
    setSuccess(false);
  }, [initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!code || !name || !price) {
      setError("Code, Name, and Price are required.");
      return;
    }

    let parsedSchema = null;
    if (resultFormat === ResultFormatType.MULTI_FIELD && schemaText) {
      try {
        parsedSchema = JSON.parse(schemaText);
      } catch (err) {
        setError("Invalid JSON format for multi-field schema. Make sure it's valid JSON.");
        return;
      }
    } else if (resultFormat === ResultFormatType.MULTI_FIELD && !schemaText) {
      // Provide a default schema template for multi-field tests
      parsedSchema = {
        fields: [
          { name: "parameter1", displayName: "Parameter 1", type: "numeric", unit: "mg/dL", refLow: 0, refHigh: 10 },
          { name: "parameter2", displayName: "Parameter 2", type: "numeric", unit: "mg/dL", refLow: 0, refHigh: 10 }
        ]
      };
    }

    startTransition(async () => {
      try {
        const payload = {
          code: code.toUpperCase().trim(),
          name,
          category,
          sampleType,
          price: parseFloat(price),
          turnaroundHours: turnaroundHours ? parseInt(turnaroundHours) : null,
          resultFormat,
          unit: unit || null,
          referenceRangeLow: referenceRangeLow ? parseFloat(referenceRangeLow) : null,
          referenceRangeHigh: referenceRangeHigh ? parseFloat(referenceRangeHigh) : null,
          referenceRangeText: referenceRangeText || null,
          resultSchema: parsedSchema,
        };

        if (initialData) {
          await updateTest(initialData.id, payload);
        } else {
          await createTest(payload);
          // Reset
          setCode("");
          setName("");
          setPrice("");
          setTurnaroundHours("24");
          setResultFormat(ResultFormatType.NUMERIC);
          setUnit("");
          setReferenceRangeLow("");
          setReferenceRangeHigh("");
          setReferenceRangeText("");
          setSchemaText("");
        }
        setSuccess(true);
      } catch (err: any) {
        setError(err.message || "Failed to save test");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-xs">
      {error && (
        <div className="rounded-md bg-rose-50 border border-rose-200 p-3 text-rose-700 font-semibold">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-md bg-emerald-50 border border-emerald-200 p-3 text-emerald-700 font-semibold">
          Test registered successfully!
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Test Code *</label>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500 font-mono uppercase"
            placeholder="e.g. CBC, FBS"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Test Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
            placeholder="e.g. Complete Blood Count"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 bg-white outline-none focus:border-teal-500"
          >
            <option value="Biochemistry">Biochemistry</option>
            <option value="Hematology">Hematology</option>
            <option value="Immunology">Immunology</option>
            <option value="Serology">Serology</option>
            <option value="Microbiology">Microbiology</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Sample Type</label>
          <input
            type="text"
            value={sampleType}
            onChange={(e) => setSampleType(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
            placeholder="e.g. Serum, Whole Blood"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Price (INR) *</label>
          <input
            type="number"
            step="0.01"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
            placeholder="350.00"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Target TAT (Hours)</label>
          <input
            type="number"
            value={turnaroundHours}
            onChange={(e) => setTurnaroundHours(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
            placeholder="24"
          />
        </div>
      </div>

      <div>
        <label className="block font-semibold text-slate-700 mb-1">Result Format</label>
        <select
          value={resultFormat}
          onChange={(e) => setResultFormat(e.target.value as ResultFormatType)}
          className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 bg-white outline-none focus:border-teal-500"
        >
          <option value={ResultFormatType.NUMERIC}>Numeric (e.g. 98.4)</option>
          <option value={ResultFormatType.TEXT}>Text / String (e.g. Positive)</option>
          <option value={ResultFormatType.BOOLEAN}>Yes/No (Reactive / Non-Reactive)</option>
          <option value={ResultFormatType.MULTI_FIELD}>Multi-Field Schema (e.g. CBC Panel)</option>
        </select>
      </div>

      {resultFormat === ResultFormatType.NUMERIC && (
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Low Range</label>
            <input
              type="number"
              step="any"
              value={referenceRangeLow}
              onChange={(e) => setReferenceRangeLow(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
              placeholder="70"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">High Range</label>
            <input
              type="number"
              step="any"
              value={referenceRangeHigh}
              onChange={(e) => setReferenceRangeHigh(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
              placeholder="100"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Unit</label>
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
              placeholder="mg/dL"
            />
          </div>
        </div>
      )}

      {resultFormat !== ResultFormatType.MULTI_FIELD && (
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Reference Interval Text</label>
          <input
            type="text"
            value={referenceRangeText}
            onChange={(e) => setReferenceRangeText(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
            placeholder="e.g. 70.00 - 100.00 mg/dL"
          />
        </div>
      )}

      {resultFormat === ResultFormatType.MULTI_FIELD && (
        <div>
          <label className="block font-semibold text-slate-700 mb-1">
            Multi-field Schema (JSON format)
          </label>
          <textarea
            value={schemaText}
            onChange={(e) => setSchemaText(e.target.value)}
            rows={4}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono outline-none focus:border-teal-500 resize-y"
            placeholder='{"fields":[{"name":"hb","displayName":"Hemoglobin","type":"numeric","unit":"g/dL","refLow":12,"refHigh":16}]}'
          />
          <p className="text-xxs text-slate-400 mt-1">
            Leave blank for a default 2-parameter numerical sub-test schema.
          </p>
        </div>
      )}

      <div className="flex gap-2">
        {initialData && (
          <button
            type="button"
            onClick={onCancel}
            className="w-1/3 rounded-md border border-slate-350 bg-white py-2 font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer text-sm"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isPending}
          className={`${initialData ? "w-2/3" : "w-full"} rounded-md bg-teal-700 py-2 font-bold text-white hover:bg-teal-850 transition-colors disabled:opacity-50 cursor-pointer shadow-sm text-sm`}
        >
          {isPending 
            ? (initialData ? "Updating..." : "Adding...") 
            : (initialData ? "Update Test" : "Add Investigation Test")
          }
        </button>
      </div>
    </form>
  );
}
