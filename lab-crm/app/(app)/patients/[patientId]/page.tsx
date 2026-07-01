import React from "react";
import prisma from "../../../../lib/db/prisma";
import Link from "next/link";
import { StatusBadge } from "../../../../components/ui/StatusBadge";
import { Money } from "../../../../components/ui/Money";
import { notFound } from "next/navigation";
import { PatientDetailActions } from "./PatientDetailActions";

export const revalidate = 0; // Dynamic server component

interface PageProps {
  params: Promise<{ patientId: string }>;
}

export default async function PatientDetailPage({ params }: PageProps) {
  const { patientId } = await params;

  // Fetch patient profile
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    include: {
      referralDoctor: true,
      clinic: true,
      orders: {
        include: {
          items: { include: { test: true } },
          invoice: true,
        },
        orderBy: { createdAt: "desc" }
      }
    }
  });

  if (!patient || patient.deletedAt) {
    notFound();
  }

  // Fetch doctors and clinics for the edit form dropdowns
  const [doctors, clinics] = await Promise.all([
    prisma.referralDoctor.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } }),
    prisma.partnerClinic.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } })
  ]);

  const age = patient.birthDate
    ? Math.floor((Date.now() - new Date(patient.birthDate).getTime()) / 31557600000)
    : "N/A";

  const totalBilled = patient.orders.reduce((sum, o) => sum + Number(o.invoice?.totalAmount || 0), 0);
  const totalDues = patient.orders.reduce((sum, o) => sum + Number(o.invoice?.dueAmount || 0), 0);

  // Fetch patient specific activities
  const activities = await prisma.activityLog.findMany({
    where: {
      entityType: "PATIENT",
      entityId: patient.id
    },
    orderBy: { createdAt: "desc" },
    include: { actor: true }
  });

  return (
    <div className="space-y-6">
      {/* Header breadcrumb */}
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <Link href="/patients" className="hover:text-teal-700">Patients</Link>
        <span>/</span>
        <span className="text-slate-800">Profile ({patient.mrn})</span>
      </div>

      {/* Main Panel grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column: Demographics & Profile Summary */}
        <div className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <div className="border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-black text-slate-900">{patient.firstName} {patient.lastName}</h3>
              <p className="text-xs text-slate-400 mt-0.5">MRN: {patient.mrn}</p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Gender:</span>
                <span className="text-slate-800 font-bold">{patient.gender}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Age:</span>
                <span className="text-slate-800 font-bold">{age} Yrs</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Phone:</span>
                <span className="text-slate-800 font-bold">{patient.phone || "-"}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Email:</span>
                <span className="text-slate-800 font-bold break-all">{patient.email || "-"}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Birth Date:</span>
                <span className="text-slate-800 font-bold">
                  {patient.birthDate ? new Date(patient.birthDate).toLocaleDateString() : "-"}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-3">
                <span className="font-semibold text-slate-500">Doctor:</span>
                <span className="text-slate-800 font-bold">{patient.referralDoctor?.name || "Self / Walk-in"}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Clinic:</span>
                <span className="text-slate-800 font-bold">{patient.clinic?.name || "None / Walk-in"}</span>
              </div>
            </div>

            <div className="border-t border-slate-200 mt-4 pt-4 text-xs">
              <span className="font-semibold text-slate-500 block mb-1">Address:</span>
              <p className="text-slate-850 font-medium">
                {patient.addressLine ? `${patient.addressLine}, ` : ""}
                {patient.city ? `${patient.city}, ` : ""}
                {patient.state ? `${patient.state} ` : ""}
                {patient.postalCode || ""}
                {!patient.addressLine && !patient.city && "-"}
              </p>
            </div>

            {patient.notes && (
              <div className="border-t border-slate-200 mt-4 pt-4 text-xs">
                <span className="font-semibold text-slate-500 block mb-1">Notes:</span>
                <p className="bg-slate-50 p-2.5 rounded text-slate-700 italic leading-relaxed">{patient.notes}</p>
              </div>
            )}
            <PatientDetailActions patient={patient} doctors={doctors} clinics={clinics} />
          </div>

          {/* Account/Billing Summary Card */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-4">
              Billing Ledger Summary
            </h4>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Total Billed:</span>
                <span className="text-slate-900 font-bold"><Money amount={totalBilled} /></span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="font-semibold text-slate-500">Outstanding Dues:</span>
                <span className="text-rose-700 font-black"><Money amount={totalDues} /></span>
              </div>
              <div className="flex justify-between">
                <span className="font-semibold text-slate-500">Total Orders:</span>
                <span className="text-slate-950 font-bold">{patient.orders.length}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Order History and Logs */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order history */}
          <div className="rounded-lg border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-200 px-5 py-4">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Diagnostic Order History</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {patient.orders.length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-400 italic">No orders registered for this patient.</p>
              ) : (
                patient.orders.map((order) => (
                  <div key={order.id} className="p-5 hover:bg-slate-50/50 transition-colors flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <Link href={`/orders/${order.id}`} className="text-sm font-bold text-teal-700 hover:underline">
                          {order.orderNumber}
                        </Link>
                        <StatusBadge status={order.status} />
                      </div>
                      <p className="text-xxs text-slate-400 mt-1">
                        Ordered on {new Date(order.createdAt).toLocaleDateString()}
                      </p>
                      <div className="flex gap-2 flex-wrap mt-2">
                        {order.items.map((i) => (
                          <span key={i.id} className="inline-block rounded bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-xxs font-semibold text-slate-600">
                            {i.test.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="text-left sm:text-right text-xs">
                      <div>
                        <span className="text-slate-500">Total:</span>{" "}
                        <span className="font-bold text-slate-800"><Money amount={Number(order.invoice?.totalAmount || 0)} /></span>
                      </div>
                      {Number(order.invoice?.dueAmount || 0) > 0 && (
                        <div className="mt-1">
                          <span className="text-rose-600 font-semibold">Due:</span>{" "}
                          <span className="font-black text-rose-700"><Money amount={Number(order.invoice?.dueAmount || 0)} /></span>
                        </div>
                      )}
                      <Link href={`/orders/${order.id}`} className="inline-block mt-3 text-teal-700 font-bold hover:text-teal-900 hover:underline">
                        Order Details →
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Activity Logs */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-4">
              Patient Audit History
            </h3>
            <div className="space-y-4">
              {activities.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No logs found.</p>
              ) : (
                activities.map((log) => (
                  <div key={log.id} className="text-xxs text-slate-600 border-l-2 border-slate-200 pl-3">
                    <span className="font-bold text-slate-900">{log.action}</span>
                    <span className="text-slate-400"> • By {log.actor?.name || "System"} • {new Date(log.createdAt).toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
