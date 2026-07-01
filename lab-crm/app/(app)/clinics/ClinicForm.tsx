"use client";

import React, { useState, useEffect, useTransition } from "react";
import { createClinic, updateClinic } from "../../../server/actions/clinics";

export function ClinicForm({ initialData, onCancel }: { initialData?: any; onCancel?: () => void }) {
  const [name, setName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [notes, setNotes] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setName(initialData?.name || "");
    setContactName(initialData?.contactName || "");
    setPhone(initialData?.phone || "");
    setEmail(initialData?.email || "");
    setAddressLine(initialData?.addressLine || "");
    setCity(initialData?.city || "");
    setState(initialData?.state || "");
    setNotes(initialData?.notes || "");
    setError(null);
    setSuccess(false);
  }, [initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!name) {
      setError("Clinic name is required.");
      return;
    }

    startTransition(async () => {
      try {
        const payload = {
          name,
          contactName: contactName || null,
          phone: phone || null,
          email: email || null,
          addressLine: addressLine || null,
          city: city || null,
          state: state || null,
          notes: notes || null,
        };

        if (initialData) {
          await updateClinic(initialData.id, payload);
        } else {
          await createClinic(payload);
          // Reset
          setName("");
          setContactName("");
          setPhone("");
          setEmail("");
          setAddressLine("");
          setCity("");
          setState("");
          setNotes("");
        }
        setSuccess(true);
      } catch (err: any) {
        setError(err.message || "Failed to save clinic");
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
          Clinic added successfully!
        </div>
      )}

      <div>
        <label className="block font-semibold text-slate-700 mb-1">Clinic Name *</label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
          placeholder="e.g. Apex Diagnostics"
        />
      </div>

      <div>
        <label className="block font-semibold text-slate-700 mb-1">Contact Person</label>
        <input
          type="text"
          value={contactName}
          onChange={(e) => setContactName(e.target.value)}
          className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
          placeholder="e.g. Dr. S. Roy"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Phone</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
          />
        </div>
      </div>

      <div>
        <label className="block font-semibold text-slate-700 mb-1">Address Line</label>
        <input
          type="text"
          value={addressLine}
          onChange={(e) => setAddressLine(e.target.value)}
          className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block font-semibold text-slate-700 mb-1">City</label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">State</label>
          <input
            type="text"
            value={state}
            onChange={(e) => setState(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
          />
        </div>
      </div>

      <div>
        <label className="block font-semibold text-slate-700 mb-1">Notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500 resize-none"
        />
      </div>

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
            : (initialData ? "Update Clinic" : "Add Partner Clinic")
          }
        </button>
      </div>
    </form>
  );
}
