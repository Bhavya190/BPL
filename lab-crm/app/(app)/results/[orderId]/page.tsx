import React from "react";
import prisma from "../../../../lib/db/prisma";
import { ResultEntryForm } from "./ResultEntryForm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { serializeDecimals } from "../../../../lib/db/serialize";

export const revalidate = 0; // Dynamic server component

interface PageProps {
  params: Promise<{ orderId: string }>;
}

export default async function OrderResultEntryPage({ params }: PageProps) {
  const { orderId } = await params;

  // Fetch the order, patient, and items with test structures and result records
  const order = await prisma.labOrder.findUnique({
    where: { id: orderId },
    include: {
      patient: true,
      items: {
        include: {
          test: true,
          result: true,
        },
        orderBy: { sortOrder: "asc" }
      }
    }
  });

  if (!order) {
    notFound();
  }

  const serializedOrder = serializeDecimals(order);

  return (
    <div className="space-y-6">
      {/* Header breadcrumb */}
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <Link href="/results" className="hover:text-teal-700">Results Worklist</Link>
        <span>/</span>
        <span className="text-slate-800">Entry ({order.orderNumber})</span>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Result Entry for {order.orderNumber}</h2>
          <p className="text-sm text-slate-500 font-medium">
            Patient: <span className="font-semibold text-slate-850">{order.patient.firstName} {order.patient.lastName}</span> ({order.patient.mrn})
          </p>
        </div>
      </div>

      {/* Main Results Form container */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-xs">
        <ResultEntryForm order={serializedOrder} />
      </div>
    </div>
  );
}
