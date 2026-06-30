import React from "react";
import prisma from "../../../lib/db/prisma";
import { ClinicForm } from "./ClinicForm";
import { Money } from "../../../components/ui/Money";

export const revalidate = 0; // Dynamic server component

export default async function ClinicsPage() {
  const clinics = await prisma.partnerClinic.findMany({
    where: { deletedAt: null },
    include: {
      doctors: true,
      orders: {
        include: { invoice: true }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Partner Clinics</h2>
        <p className="text-sm text-slate-500 font-medium">Manage and track clinic accounts and corporate clients</p>
      </div>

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
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {clinics.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400 italic">
                      No partner clinics registered.
                    </td>
                  </tr>
                ) : (
                  clinics.map((c) => {
                    const doctorsCount = c.doctors.length;
                    const referralsCount = c.orders.length;
                    const revenue = c.orders.reduce((sum, o) => sum + Number(o.invoice?.totalAmount || 0), 0);
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">
                          {c.name}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                          {c.contactName || "-"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-500 text-center sm:text-left">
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
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Register Clinic Form */}
        <div>
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-4">
              Add Partner Clinic
            </h3>
            <ClinicForm />
          </div>
        </div>
      </div>
    </div>
  );
}
