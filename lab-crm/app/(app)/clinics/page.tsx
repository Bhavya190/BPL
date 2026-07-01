import React from "react";
import prisma from "../../../lib/db/prisma";
import { ClinicsClient } from "./ClinicsClient";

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

      <ClinicsClient clinics={clinics} />
    </div>
  );
}
