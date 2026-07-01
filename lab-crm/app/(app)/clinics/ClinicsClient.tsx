"use client";

import React, { useState, useTransition } from "react";
import { ClinicForm } from "./ClinicForm";
import { Money } from "../../../components/ui/Money";
import { archiveClinic } from "../../../server/actions/clinics";

export function ClinicsClient({ clinics }: { clinics: any[] }) {
  const [editingClinic, setEditingClinic] = useState<any | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleArchive = (id: string, name: string) => {
    if (confirm(`Are you sure you want to archive "${name}"? Linked doctors and patient references will remain, but this clinic will be hidden from registries.`)) {
      startTransition(async () => {
        try {
          await archiveClinic(id);
          if (editingClinic?.id === id) {
            setEditingClinic(null);
          }
        } catch (err: any) {
          alert(err.message || "Failed to archive clinic");
        }
      });
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      {/* Left Column: Clinics list */}
      <div className="xl:col-span-2 space-y-4">
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Clinic Name</th>
                <th className="px-4 py-3">Contact Person</th>
                <th className="px-4 py-3">Linked Doctors</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3 text-center">Referrals</th>
                <th className="px-4 py-3 text-right">Revenue</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {clinics.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400 italic">
                    No partner clinics registered.
                  </td>
                </tr>
              ) : (
                clinics.map((c) => {
                  const doctorsCount = c.doctors.length;
                  const referralsCount = c.orders.length;
                  const revenue = c.orders.reduce((sum: number, o: any) => sum + Number(o.invoice?.totalAmount || 0), 0);
                  const isCurrentEditing = editingClinic?.id === c.id;

                  return (
                    <tr 
                      key={c.id} 
                      className={`transition-colors hover:bg-slate-50/50 ${
                        isCurrentEditing ? "bg-teal-50/30" : ""
                      }`}
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">
                        {c.name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {c.contactName || "-"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">
                          {doctorsCount} Doctors
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {c.phone || "-"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-center text-slate-700 font-bold">
                        {referralsCount}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-black text-teal-700">
                        <Money amount={revenue} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold space-x-2">
                        <button
                          onClick={() => setEditingClinic(c)}
                          className="text-teal-700 hover:text-teal-900 hover:underline cursor-pointer disabled:opacity-50"
                          disabled={isPending}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleArchive(c.id, c.name)}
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

      {/* Right Column: Add/Edit Clinic Form */}
      <div>
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-4">
            {editingClinic ? "Edit Partner Clinic" : "Add Partner Clinic"}
          </h3>
          <ClinicForm 
            initialData={editingClinic} 
            onCancel={() => setEditingClinic(null)} 
          />
        </div>
      </div>
    </div>
  );
}
