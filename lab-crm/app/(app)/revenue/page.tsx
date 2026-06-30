import React from "react";
import prisma from "../../../lib/db/prisma";
import { Money } from "../../../components/ui/Money";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import Link from "next/link";

export const revalidate = 0; // Dynamic server component

export default async function RevenuePage() {
  // 1. Fetch Aggregated Metrics
  const [invoicesAgg, paymentsAgg] = await Promise.all([
    prisma.invoice.aggregate({
      where: { status: { not: "VOID" } },
      _sum: {
        totalAmount: true,
        collectedAmount: true,
        dueAmount: true,
        discountAmount: true,
      }
    }),
    prisma.payment.aggregate({
      _sum: { amount: true }
    })
  ]);

  const totalBilled = Number(invoicesAgg._sum.totalAmount || 0);
  const totalCollected = Number(invoicesAgg._sum.collectedAmount || 0);
  const totalDues = Number(invoicesAgg._sum.dueAmount || 0);
  const totalDiscounts = Number(invoicesAgg._sum.discountAmount || 0);

  // 2. Fetch Invoices Registry
  const invoices = await prisma.invoice.findMany({
    where: { status: { not: "VOID" } },
    include: {
      order: {
        include: { patient: true }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  // 3. Payment Mode breakdown
  const paymentsByMode = await prisma.payment.groupBy({
    by: ["mode"],
    _sum: { amount: true }
  });

  // 4. Revenue by Doctor
  const doctors = await prisma.referralDoctor.findMany({
    where: { deletedAt: null },
    include: {
      orders: {
        include: { invoice: true }
      }
    }
  });

  const docContributions = doctors
    .map((doc) => {
      const sum = doc.orders.reduce((acc, o) => acc + Number(o.invoice?.totalAmount || 0), 0);
      return { id: doc.id, name: doc.name, specialty: doc.specialty || "General", revenue: sum };
    })
    .filter((d) => d.revenue > 0)
    .sort((a, b) => b.revenue - a.revenue);

  // 5. Revenue by Clinic
  const clinics = await prisma.partnerClinic.findMany({
    where: { deletedAt: null },
    include: {
      orders: {
        include: { invoice: true }
      }
    }
  });

  const clinicContributions = clinics
    .map((c) => {
      const sum = c.orders.reduce((acc, o) => acc + Number(o.invoice?.totalAmount || 0), 0);
      return { id: c.id, name: c.name, contact: c.contactName || "N/A", revenue: sum };
    })
    .filter((cl) => cl.revenue > 0)
    .sort((a, b) => b.revenue - a.revenue);

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Financial Ledger</h2>
        <p className="text-sm text-slate-500 font-medium">Track billing invoices, collections, receivables, and referral revenues</p>
      </div>

      {/* Financial KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xxs">
          <p className="text-xxs font-bold uppercase tracking-wider text-slate-400">Total Billed (Sales)</p>
          <h3 className="mt-2 text-2xl font-black text-slate-900"><Money amount={totalBilled} /></h3>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xxs">
          <p className="text-xxs font-bold uppercase tracking-wider text-slate-400">Total Collected</p>
          <h3 className="mt-2 text-2xl font-black text-emerald-700"><Money amount={totalCollected} /></h3>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xxs">
          <p className="text-xxs font-bold uppercase tracking-wider text-slate-400">Outstanding Accounts Receivable</p>
          <h3 className="mt-2 text-2xl font-black text-rose-700"><Money amount={totalDues} /></h3>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xxs">
          <p className="text-xxs font-bold uppercase tracking-wider text-slate-400">Total Discounts Applied</p>
          <h3 className="mt-2 text-2xl font-black text-slate-500"><Money amount={totalDiscounts} /></h3>
        </div>
      </div>

      {/* Breakdowns section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Payment mode */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-3">
            Payment Mode Distribution
          </h3>
          <div className="space-y-3">
            {paymentsByMode.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No collections recorded.</p>
            ) : (
              paymentsByMode.map((pm) => (
                <div key={pm.mode} className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 last:border-0 last:pb-0">
                  <span className="font-bold text-slate-700">{pm.mode}</span>
                  <span className="font-black text-slate-900"><Money amount={Number(pm._sum.amount || 0)} /></span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Doctor Share */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-3">
            Sales by Referral Doctor
          </h3>
          <div className="space-y-3">
            {docContributions.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No referral sales.</p>
            ) : (
              docContributions.map((dc) => (
                <div key={dc.id} className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 last:border-0 last:pb-0">
                  <div>
                    <p className="font-bold text-slate-805">{dc.name}</p>
                    <p className="text-xxs text-slate-400 mt-0.5">{dc.specialty}</p>
                  </div>
                  <span className="font-black text-teal-700"><Money amount={dc.revenue} /></span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Clinic Share */}
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-3">
            Sales by Clinic
          </h3>
          <div className="space-y-3">
            {clinicContributions.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No clinic volume sales.</p>
            ) : (
              clinicContributions.map((cc) => (
                <div key={cc.id} className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 last:border-0 last:pb-0">
                  <div>
                    <p className="font-bold text-slate-805">{cc.name}</p>
                    <p className="text-xxs text-slate-400 mt-0.5">Contact: {cc.contact}</p>
                  </div>
                  <span className="font-black text-teal-700"><Money amount={cc.revenue} /></span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Invoices registry */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Invoices Registry</h3>
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-xs">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Invoice Number</th>
                <th className="px-4 py-3">Order No</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Invoice Date</th>
                <th className="px-4 py-3">Invoice Status</th>
                <th className="px-4 py-3 text-right">Discount</th>
                <th className="px-4 py-3 text-right">Collected</th>
                <th className="px-4 py-3 text-right">Outstanding Due</th>
                <th className="px-4 py-3 text-right">Total Bill</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-sm text-slate-400 italic">
                    No active invoices in database.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-slate-900">
                      {inv.invoiceNumber}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-500 font-bold">
                      <Link href={`/orders/${inv.orderId}`} className="text-teal-700 hover:underline">
                        {inv.order.orderNumber}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">
                      {inv.order.patient.firstName} {inv.order.patient.lastName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                      {inv.createdAt ? new Date(inv.createdAt).toLocaleDateString() : "-"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge status={inv.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-slate-500 font-mono">
                      <Money amount={inv.discountAmount} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-emerald-700 font-mono">
                      <Money amount={inv.collectedAmount} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-black text-rose-700 font-mono">
                      <Money amount={inv.dueAmount} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-black text-slate-950 font-mono">
                      <Money amount={inv.totalAmount} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
