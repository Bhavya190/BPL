import React from "react";
import prisma from "../../../lib/db/prisma";
import { DoctorsClient } from "./DoctorsClient";

export const revalidate = 0; // Dynamic server component

export default async function DoctorsPage() {
  const doctors = await prisma.referralDoctor.findMany({
    where: { deletedAt: null },
    include: {
      clinic: true,
      orders: {
        include: { invoice: true }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  const clinics = await prisma.partnerClinic.findMany({
    where: { deletedAt: null }
  });

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Referral Doctors</h2>
        <p className="text-sm text-slate-500 font-medium">Manage and track referring medical professionals</p>
      </div>

      <DoctorsClient doctors={doctors} clinics={clinics} />
    </div>
  );
}
