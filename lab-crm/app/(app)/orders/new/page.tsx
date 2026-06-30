import React from "react";
import prisma from "../../../../lib/db/prisma";
import { OrderWizard } from "./OrderWizard";
import Link from "next/link";
import { serializeDecimals } from "../../../../lib/db/serialize";

export const revalidate = 0; // Dynamic server component

export default async function NewOrderPage() {
  const [patients, doctors, clinics, tests] = await Promise.all([
    prisma.patient.findMany({ where: { deletedAt: null }, orderBy: { firstName: "asc" } }),
    prisma.referralDoctor.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } }),
    prisma.partnerClinic.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" } }),
    prisma.test.findMany({ where: { isActive: true, deletedAt: null }, orderBy: { name: "asc" } })
  ]);

  const serializedTests = serializeDecimals(tests);

  return (
    <div className="space-y-6">
      {/* Header breadcrumb */}
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <Link href="/orders" className="hover:text-teal-700">Orders</Link>
        <span>/</span>
        <span className="text-slate-800">New Order Wizard</span>
      </div>

      <div>
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">New Lab Request</h2>
        <p className="text-sm text-slate-500 font-medium">Register test requests, specify billing details, and process initial collections</p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
        <OrderWizard patients={patients} doctors={doctors} clinics={clinics} tests={serializedTests} />
      </div>
    </div>
  );
}
