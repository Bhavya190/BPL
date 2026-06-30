import React from "react";
import prisma from "../../../lib/db/prisma";
import Link from "next/link";
import { PatientForm } from "./PatientForm";

export const revalidate = 0; // Dynamic server component

interface PageProps {
  searchParams: Promise<{ search?: string }>;
}

export default async function PatientsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const search = params.search || "";

  // 1. Fetch patients with matching filter
  const patients = await prisma.patient.findMany({
    where: {
      deletedAt: null,
      OR: [
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName: { contains: search, mode: "insensitive" } },
        { mrn: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } }
      ]
    },
    include: {
      referralDoctor: true,
      clinic: true,
      orders: {
        include: { invoice: true }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  // 2. Fetch doctors and clinics for dropdown selection in the form
  const [doctors, clinics] = await Promise.all([
    prisma.referralDoctor.findMany({ where: { deletedAt: null } }),
    prisma.partnerClinic.findMany({ where: { deletedAt: null } })
  ]);

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Patient Registry</h2>
        <p className="text-sm text-slate-500 font-medium">Search and manage diagnostic patients</p>
      </div>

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
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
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
                        <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                          <div>{p.referralDoctor?.name || "Self / Walk-in"}</div>
                          {p.clinic && <div className="text-xxs text-slate-400 mt-0.5">{p.clinic.name}</div>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <Link
                            href={`/patients/${p.id}`}
                            className="text-teal-700 font-bold hover:text-teal-900 hover:underline"
                          >
                            View Profile →
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Quick Add Form */}
        <div>
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-4">
              Add New Patient
            </h3>
            <PatientForm doctors={doctors} clinics={clinics} />
          </div>
        </div>
      </div>
    </div>
  );
}
