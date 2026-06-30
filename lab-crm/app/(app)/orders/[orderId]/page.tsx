import React from "react";
import prisma from "../../../../lib/db/prisma";
import Link from "next/link";
import { StatusBadge } from "../../../../components/ui/StatusBadge";
import { Money } from "../../../../components/ui/Money";
import { OrderActions } from "./OrderActions";
import { notFound } from "next/navigation";
import { serializeDecimals } from "../../../../lib/db/serialize";

export const revalidate = 0; // Dynamic server component

interface PageProps {
  params: Promise<{ orderId: string }>;
}

export default async function OrderDetailPage({ params }: PageProps) {
  const { orderId } = await params;

  // Fetch full order details
  const order = await prisma.labOrder.findUnique({
    where: { id: orderId },
    include: {
      patient: true,
      referralDoctor: true,
      clinic: true,
      invoice: {
        include: {
          payments: {
            include: { receivedBy: true }
          }
        }
      },
      items: {
        include: {
          test: true,
          result: true,
        }
      }
    }
  });

  if (!order) {
    notFound();
  }

  // Fetch order activity logs
  const activities = await prisma.activityLog.findMany({
    where: {
      entityType: "LAB_ORDER",
      entityId: order.id
    },
    orderBy: { createdAt: "desc" },
    include: { actor: true }
  });

  const age = order.patient.birthDate
    ? Math.floor((Date.now() - new Date(order.patient.birthDate).getTime()) / 31557600000)
    : "N/A";

  const serializedOrder = serializeDecimals(order);

  return (
    <div className="space-y-6">
      {/* Header breadcrumb */}
      <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
        <div className="flex items-center gap-2">
          <Link href="/orders" className="hover:text-teal-700">Orders</Link>
          <span>/</span>
          <span className="text-slate-800">Details ({order.orderNumber})</span>
        </div>
        <Link href={`/patients/${order.patient.id}`} className="text-teal-700 font-bold hover:underline">
          View Patient Profile →
        </Link>
      </div>

      {/* Title */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Order {order.orderNumber}</h2>
            <StatusBadge status={order.status} />
          </div>
          <p className="text-sm text-slate-500 font-medium">
            Registered on {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>
        
        {/* Sample Status and Cancellation controls */}
        <OrderActions order={serializedOrder} />
      </div>

      {/* Main Grid content */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column: Investigations & Activity */}
        <div className="lg:col-span-2 space-y-6">
          {/* Investigations */}
          <div className="rounded-lg border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-200 px-5 py-4">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Ordered Investigations</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead className="bg-slate-50 text-slate-700 font-bold uppercase">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Investigation Name</th>
                    <th className="px-4 py-3">Sample Type</th>
                    <th className="px-4 py-3">Result State</th>
                    <th className="px-4 py-3 text-right">Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {order.items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-slate-950">
                        {item.test.code}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">
                        {item.test.name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {item.test.sampleType}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {item.result ? (
                          <StatusBadge status={item.result.status} />
                        ) : (
                          <span className="text-slate-400 italic">None</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-slate-700">
                        <Money amount={item.priceAtOrder} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Activity Logs */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-4">
              Audit Operations Log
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

        {/* Right Column: Patient profile, Invoice and Payments */}
        <div className="space-y-6">
          {/* Patient Card */}
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-3">
              Patient Demographics
            </h3>
            <div className="space-y-2 text-xs">
              <p className="font-bold text-slate-905">{order.patient.firstName} {order.patient.lastName}</p>
              <p className="text-slate-500 font-medium">MRN: <span className="font-mono text-slate-800 font-bold">{order.patient.mrn}</span></p>
              <p className="text-slate-500 font-medium">Gender / Age: <span className="text-slate-800 font-bold">{order.patient.gender} / {age} Yrs</span></p>
              {order.patient.phone && <p className="text-slate-500 font-medium">Phone: <span className="text-slate-800 font-bold">{order.patient.phone}</span></p>}
              <p className="text-slate-500 font-medium border-t border-slate-100 pt-2">Referred By: <span className="text-slate-800 font-bold">{order.referralDoctor?.name || "Self / Walk-in"}</span></p>
              <p className="text-slate-500 font-medium">Clinic Center: <span className="text-slate-800 font-bold">{order.clinic?.name || "Independent"}</span></p>
            </div>
          </div>

          {/* Invoicing details */}
          {order.invoice && (
            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  Invoice {order.invoice.invoiceNumber}
                </h3>
                <StatusBadge status={order.invoice.status} />
              </div>

              <div className="space-y-2 text-xs text-slate-700 mb-4 border-b border-slate-100 pb-3">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-bold text-slate-900"><Money amount={order.invoice.subtotal} /></span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Discount:</span>
                  <span className="font-bold">- <Money amount={order.invoice.discountAmount} /></span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 border-t border-slate-100 pt-2">
                  <span>Total Amount:</span>
                  <span><Money amount={order.invoice.totalAmount} /></span>
                </div>
                <div className="flex justify-between text-teal-700">
                  <span>Collected:</span>
                  <span><Money amount={order.invoice.collectedAmount} /></span>
                </div>
                <div className="flex justify-between font-black text-rose-700 border-t border-slate-200 pt-2">
                  <span>Due Balance:</span>
                  <span><Money amount={order.invoice.dueAmount} /></span>
                </div>
              </div>

              {/* Payments log */}
              <div className="space-y-3">
                <h4 className="font-semibold text-slate-700 text-xs">Payments History</h4>
                {order.invoice.payments.length === 0 ? (
                  <p className="text-xxs text-slate-400 italic">No payments recorded.</p>
                ) : (
                  <div className="space-y-2">
                    {order.invoice.payments.map((p) => (
                      <div key={p.id} className="bg-slate-50 p-2.5 rounded border border-slate-100 text-xxs flex items-center justify-between">
                        <div>
                          <p className="font-bold text-slate-800"><Money amount={p.amount} /> via {p.mode}</p>
                          <p className="text-slate-400 mt-0.5">
                            {new Date(p.paidAt).toLocaleDateString()} • By {p.receivedBy?.name || "System"}
                          </p>
                          {p.reference && <p className="text-slate-500 font-mono mt-0.5">Ref: {p.reference}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
