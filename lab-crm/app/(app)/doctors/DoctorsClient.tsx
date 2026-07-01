"use client";

import React, { useState, useTransition } from "react";
import { DoctorForm } from "./DoctorForm";
import { Money } from "../../../components/ui/Money";
import { archiveDoctor } from "../../../server/actions/doctors";

export function DoctorsClient({ doctors, clinics }: { doctors: any[]; clinics: any[] }) {
  const [editingDoctor, setEditingDoctor] = useState<any | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleArchive = (id: string, name: string) => {
    if (confirm(`Are you sure you want to archive "${name}"? Patient references will remain, but this doctor will be hidden from registries.`)) {
      startTransition(async () => {
        try {
          await archiveDoctor(id);
          if (editingDoctor?.id === id) {
            setEditingDoctor(null);
          }
        } catch (err: any) {
          alert(err.message || "Failed to archive doctor");
        }
      });
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      {/* Left Column: Doctor List */}
      <div className="xl:col-span-2 space-y-4">
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Doctor Name</th>
                <th className="px-4 py-3">Specialty</th>
                <th className="px-4 py-3">Linked Clinic</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3 text-center">Referrals</th>
                <th className="px-4 py-3 text-right">Revenue</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {doctors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400 italic">
                    No doctors registered.
                  </td>
                </tr>
              ) : (
                doctors.map((d) => {
                  const referralsCount = d.orders.length;
                  const revenue = d.orders.reduce((sum: number, o: any) => sum + Number(o.invoice?.totalAmount || 0), 0);
                  const isCurrentEditing = editingDoctor?.id === d.id;

                  return (
                    <tr 
                      key={d.id} 
                      className={`transition-colors hover:bg-slate-50/50 ${
                        isCurrentEditing ? "bg-teal-50/30" : ""
                      }`}
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">
                        {d.name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {d.specialty || "-"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                        {d.clinic?.name || "Direct / Independent"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {d.phone || "-"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-center text-slate-700 font-bold">
                        {referralsCount}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-black text-teal-700">
                        <Money amount={revenue} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold space-x-2">
                        <button
                          onClick={() => setEditingDoctor(d)}
                          className="text-teal-700 hover:text-teal-900 hover:underline cursor-pointer disabled:opacity-50"
                          disabled={isPending}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleArchive(d.id, d.name)}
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

      {/* Right Column: Add/Edit Doctor Form */}
      <div>
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-4">
            {editingDoctor ? "Edit Referral Doctor" : "Add Referral Doctor"}
          </h3>
          <DoctorForm 
            clinics={clinics} 
            initialData={editingDoctor} 
            onCancel={() => setEditingDoctor(null)} 
          />
        </div>
      </div>
    </div>
  );
}
