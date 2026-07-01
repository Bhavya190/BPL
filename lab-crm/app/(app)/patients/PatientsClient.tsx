"use client";

import React, { useState, useTransition } from "react";
import { PatientForm } from "./PatientForm";
import Link from "next/link";
import { archivePatient } from "../../../server/actions/patients";

export function PatientsClient({ 
  patients, 
  doctors, 
  clinics, 
  search 
}: { 
  patients: any[]; 
  doctors: any[]; 
  clinics: any[]; 
  search: string; 
}) {
  const [editingPatient, setEditingPatient] = useState<any | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleArchive = (id: string, name: string) => {
    if (confirm(`Are you sure you want to archive patient "${name}"? Existing orders for this patient will remain, but the patient record will be hidden from registries.`)) {
      startTransition(async () => {
        try {
          await archivePatient(id);
          if (editingPatient?.id === id) {
            setEditingPatient(null);
          }
        } catch (err: any) {
          alert(err.message || "Failed to archive patient");
        }
      });
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      {/* Left Columns: Listing */}
      <div className="xl:col-span-2 space-y-4">
        {/* Search Form */}
        <form className="flex gap-2">
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Search by name, MRN, or phone number..."
            className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-teal-500 focus:ring-teal-500 outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-805 cursor-pointer shadow-xs"
          >
            Search
          </button>
          {search && (
            <Link
              href="/patients"
              className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-xs"
            >
              Clear
            </Link>
          )}
        </form>

        {/* Patients Table */}
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">MRN</th>
                <th className="px-4 py-3">Patient Name</th>
                <th className="px-4 py-3">Gender / Age</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Referral Channel</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {patients.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400 italic">
                    No patients found.
                  </td>
                </tr>
              ) : (
                patients.map((p) => {
                  const age = p.birthDate
                    ? Math.floor((Date.now() - new Date(p.birthDate).getTime()) / 31557600000)
                    : "N/A";
                  const isCurrentEditing = editingPatient?.id === p.id;

                  return (
                    <tr 
                      key={p.id} 
                      className={`transition-colors hover:bg-slate-50/50 ${
                        isCurrentEditing ? "bg-teal-50/30" : ""
                      }`}
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-slate-900">
                        {p.mrn}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">
                        {p.firstName} {p.lastName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {p.gender} / {age} Yrs
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {p.phone || "-"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-505">
                        <div>{p.referralDoctor?.name || "Self / Walk-in"}</div>
                        {p.clinic && <div className="text-xxs text-slate-400 mt-0.5">{p.clinic.name}</div>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold space-x-2">
                        <Link
                          href={`/patients/${p.id}`}
                          className="text-teal-700 hover:text-teal-905 hover:underline"
                        >
                          View
                        </Link>
                        <button
                          onClick={() => setEditingPatient(p)}
                          className="text-slate-600 hover:text-slate-900 hover:underline cursor-pointer disabled:opacity-50"
                          disabled={isPending}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleArchive(p.id, `${p.firstName} ${p.lastName}`)}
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

      {/* Right Column: Add/Edit Patient Form */}
      <div>
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-4">
            {editingPatient ? "Edit Patient Details" : "Add New Patient"}
          </h3>
          <PatientForm 
            doctors={doctors} 
            clinics={clinics} 
            initialData={editingPatient} 
            onCancel={() => setEditingPatient(null)} 
          />
        </div>
      </div>
    </div>
  );
}
