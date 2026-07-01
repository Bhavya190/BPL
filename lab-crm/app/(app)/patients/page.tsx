import React from "react";
import prisma from "../../../lib/db/prisma";
import { PatientsClient } from "./PatientsClient";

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
        { firstName: { contains: search } },
        { lastName: { contains: search } },
        { mrn: { contains: search } },
        { phone: { contains: search } }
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

      <PatientsClient 
        patients={patients} 
        doctors={doctors} 
        clinics={clinics} 
        search={search} 
      />
    </div>
  );
}
