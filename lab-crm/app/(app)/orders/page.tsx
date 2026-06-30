import React from "react";
import prisma from "../../../lib/db/prisma";
import Link from "next/link";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import { Money } from "../../../components/ui/Money";

export const revalidate = 0; // Dynamic server component

export default async function OrdersPage() {
  const orders = await prisma.labOrder.findMany({
    include: {
      patient: true,
      referralDoctor: true,
      clinic: true,
      invoice: true,
      items: {
        include: { test: true }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Diagnostic Orders</h2>
          <p className="text-sm text-slate-500 font-medium">Track diagnostic request states, payments, and collections</p>
        </div>
        <div>
          <Link
            href="/orders/new"
            className="inline-flex items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-850 transition-colors shadow-sm cursor-pointer"
          >
            + Create New Order
          </Link>
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-xs">
        <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
          <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3">Order Number</th>
              <th className="px-4 py-3">Order Date</th>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Tests Ordered</th>
              <th className="px-4 py-3">Sample Status</th>
              <th className="px-4 py-3">Order Status</th>
              <th className="px-4 py-3">Invoice / Dues</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-sm text-slate-400 italic">
                  No orders found.
                </td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-slate-900">
                    {o.orderNumber}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                    {new Date(o.createdAt).toLocaleDateString()} {new Date(o.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="font-semibold text-slate-800">
                      {o.patient.firstName} {o.patient.lastName}
                    </div>
                    <div className="text-xxs text-slate-400 font-mono mt-0.5">{o.patient.mrn}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600 font-medium">
                    {o.items.map((i) => i.test.code).join(", ")}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <StatusBadge status={o.sampleStatus} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {o.invoice ? (
                      <div className="space-y-0.5">
                        <div className="flex gap-2 items-center">
                          <StatusBadge status={o.invoice.status} />
                          <span className="font-mono text-xxs font-bold"><Money amount={o.invoice.totalAmount} /></span>
                        </div>
                        {Number(o.invoice.dueAmount) > 0 && (
                          <div className="text-xxs text-rose-600 font-semibold">
                            Due: <Money amount={o.invoice.dueAmount} />
                          </div>
                        )}
                      </div>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <Link
                      href={`/orders/${o.id}`}
                      className="text-teal-700 font-bold hover:text-teal-900 hover:underline"
                    >
                      Manage Order →
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
