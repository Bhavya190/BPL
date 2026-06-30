"use client";

import React, { useState, useTransition } from "react";
import { createDoctor } from "../../../server/actions/doctors";

interface Clinic {
  id: string;
  name: string;
}

export function DoctorForm({ clinics }: { clinics: Clinic[] }) {
  const [name, setName] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [clinicId, setClinicId] = useState("");
  const [notes, setNotes] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!name) {
      setError("Doctor name is required.");
      return;
    }

    startTransition(async () => {
      try {
        await createDoctor({
          name,
          specialty: specialty || null,
          phone: phone || null,
          email: email || null,
          clinicId: clinicId || null,
          notes: notes || null,
        });

        // Reset
        setName("");
        setSpecialty("");
        setPhone("");
        setEmail("");
        setClinicId("");
        setNotes("");
        setSuccess(true);
      } catch (err: any) {
        setError(err.message || "Failed to add doctor");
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
          Doctor added successfully!
        </div>
      )}

      <div>
        <label className="block font-semibold text-slate-700 mb-1">Doctor Name *</label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
          placeholder="e.g. Dr. Rajesh Varma"
        />
      </div>

      <div>
        <label className="block font-semibold text-slate-700 mb-1">Specialty</label>
        <input
          type="text"
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 outline-none focus:border-teal-500"
          placeholder="e.g. Cardiologist"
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
        <label className="block font-semibold text-slate-700 mb-1">Associated Partner Clinic</label>
        <select
          value={clinicId}
          onChange={(e) => setClinicId(e.target.value)}
          className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 bg-white outline-none focus:border-teal-500"
        >
          <option value="">None / Direct</option>
          {clinics.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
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

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-md bg-teal-700 py-2 font-bold text-white hover:bg-teal-850 transition-colors disabled:opacity-50 cursor-pointer shadow-sm text-sm"
      >
        {isPending ? "Adding..." : "Add Referral Doctor"}
      </button>
    </form>
  );
}
