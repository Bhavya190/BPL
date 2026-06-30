import React from "react";
import prisma from "../../../lib/db/prisma";
import { OrderStatus, SampleStatus } from "@prisma/client";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import { Money } from "../../../components/ui/Money";
import Link from "next/link";

export const revalidate = 0; // Dynamic server component

export default async function DashboardPage() {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // 1. Fetch metrics
  const [
    todayPatientsCount,
    collectedSamplesCount,
    pendingTestsCount,
    readyReportsCount,
    paymentsToday,
    allInvoices,
    recentLogs,
    ordersPendingCollection,
    ordersPendingResults,
    ordersPendingReports
  ] = await Promise.all([
    // Today's Patients
    prisma.patient.count({
      where: { createdAt: { gte: startOfToday } }
    }),
    // Samples Collected
    prisma.labOrder.count({
      where: { sampleStatus: SampleStatus.COLLECTED }
    }),
    // Tests Pending (In progress)
    prisma.labOrder.count({
      where: { status: OrderStatus.IN_PROGRESS }
    }),
    // Reports Ready
    prisma.labOrder.count({
      where: { status: OrderStatus.RESULTS_READY }
    }),
    // Revenue Today
    prisma.payment.aggregate({
      where: { createdAt: { gte: startOfToday } },
      _sum: { amount: true }
    }),
    // Total Dues
    prisma.invoice.aggregate({
      where: { status: { not: "VOID" } },
      _sum: { dueAmount: true }
    }),
    // Recent Activities
    prisma.activityLog.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: { actor: true }
    }),
    // Work queue: Samples to collect
    prisma.labOrder.findMany({
      where: { sampleStatus: SampleStatus.NOT_COLLECTED, status: { not: OrderStatus.CANCELLED } },
      take: 5,
      include: { patient: true, items: { include: { test: true } } },
      orderBy: { createdAt: "desc" }
    }),
    // Work queue: Results pending
    prisma.labOrder.findMany({
      where: { status: { in: [OrderStatus.SAMPLE_COLLECTED, OrderStatus.IN_PROGRESS] } },
      take: 5,
      include: { patient: true, items: { include: { test: true } } },
      orderBy: { createdAt: "desc" }
    }),
    // Work queue: Reports to generate
    prisma.labOrder.findMany({
      where: { status: OrderStatus.RESULTS_READY },
      take: 5,
      include: { patient: true },
      orderBy: { createdAt: "desc" }
    })
  ]);

  const revenueToday = Number(paymentsToday._sum.amount || 0);
  const totalDues = Number(allInvoices._sum.dueAmount || 0);

  // Top doctors and clinics contribution
  const topDoctors = await prisma.referralDoctor.findMany({
    take: 4,
    include: {
      orders: {
        include: { invoice: true }
      }
    }
  });

  const formattedDoctors = topDoctors
    .map((doc) => {
      const patientsCount = doc.orders.length;
      const revenue = doc.orders.reduce((sum, o) => sum + Number(o.invoice?.totalAmount || 0), 0);
      return { id: doc.id, name: doc.name, specialty: doc.specialty || "N/A", patientsCount, revenue };
    })
    .sort((a, b) => b.revenue - a.revenue);

  return (
    <div className="space-y-6">
      {/* Title block */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Dashboard Overview</h2>
          <p className="text-sm text-slate-500 font-medium">Real-time status updates for today</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/orders/new"
            className="inline-flex items-center justify-center rounded-md bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-850 transition-colors shadow-sm cursor-pointer"
          >
            + Create New Order
          </Link>
          <Link
            href="/patients"
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
          >
            Manage Patients
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xxs">
          <p className="text-xxs font-bold uppercase tracking-wider text-slate-400">Today's Patients</p>
          <h3 className="mt-2 text-2xl font-black text-slate-900">{todayPatientsCount}</h3>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xxs">
          <p className="text-xxs font-bold uppercase tracking-wider text-slate-400">Samples Collected</p>
          <h3 className="mt-2 text-2xl font-black text-sky-700">{collectedSamplesCount}</h3>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xxs">
          <p className="text-xxs font-bold uppercase tracking-wider text-slate-400">Tests In-Progress</p>
          <h3 className="mt-2 text-2xl font-black text-amber-700">{pendingTestsCount}</h3>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xxs">
          <p className="text-xxs font-bold uppercase tracking-wider text-slate-400">Reports Ready</p>
          <h3 className="mt-2 text-2xl font-black text-teal-700">{readyReportsCount}</h3>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xxs">
          <p className="text-xxs font-bold uppercase tracking-wider text-slate-400">Revenue Today</p>
          <h3 className="mt-2 text-2xl font-black text-emerald-700"><Money amount={revenueToday} /></h3>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xxs">
          <p className="text-xxs font-bold uppercase tracking-wider text-slate-400">Outstanding Dues</p>
          <h3 className="mt-2 text-2xl font-black text-rose-700"><Money amount={totalDues} /></h3>
        </div>
      </div>

      {/* Main Canvas Grid: Left Work Queues, Right Side Panels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column: Work Queues */}
        <div className="lg:col-span-2 space-y-6">
          {/* Queue 1: Pending Samples */}
          <div className="rounded-lg border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Samples Pending Collection</h3>
              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xxs font-bold text-rose-700">{ordersPendingCollection.length}</span>
            </div>
            <div className="divide-y divide-slate-100">
              {ordersPendingCollection.length === 0 ? (
                <p className="p-4 text-center text-sm text-slate-400 italic">No samples pending collection.</p>
              ) : (
                ordersPendingCollection.map((order) => (
                  <div key={order.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                    <div>
                      <Link href={`/orders/${order.id}`} className="text-sm font-bold text-teal-700 hover:underline">
                        {order.orderNumber}
                      </Link>
                      <p className="text-xs text-slate-700 font-semibold mt-0.5">
                        {order.patient.firstName} {order.patient.lastName}
                      </p>
                      <p className="text-xxs text-slate-400 mt-1">
                        Tests: {order.items.map((i) => i.test.code).join(", ")}
                      </p>
                    </div>
                    <Link
                      href={`/orders/${order.id}`}
                      className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Collect Sample
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Queue 2: Pending Results */}
          <div className="rounded-lg border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Pending Test Results</h3>
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xxs font-bold text-amber-700">{ordersPendingResults.length}</span>
            </div>
            <div className="divide-y divide-slate-100">
              {ordersPendingResults.length === 0 ? (
                <p className="p-4 text-center text-sm text-slate-400 italic">No pending results.</p>
              ) : (
                ordersPendingResults.map((order) => (
                  <div key={order.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                    <div>
                      <Link href={`/results/${order.id}`} className="text-sm font-bold text-teal-700 hover:underline">
                        {order.orderNumber}
                      </Link>
                      <p className="text-xs text-slate-700 font-semibold mt-0.5">
                        {order.patient.firstName} {order.patient.lastName}
                      </p>
                      <p className="text-xxs text-slate-400 mt-1">
                        Status: <StatusBadge status={order.status} />
                      </p>
                    </div>
                    <Link
                      href={`/results/${order.id}`}
                      className="rounded-md bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-100"
                    >
                      Enter Results
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Queue 3: Reports Pending Generation */}
          <div className="rounded-lg border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Ready Reports (Pending Generation)</h3>
              <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xxs font-bold text-teal-700">{ordersPendingReports.length}</span>
            </div>
            <div className="divide-y divide-slate-100">
              {ordersPendingReports.length === 0 ? (
                <p className="p-4 text-center text-sm text-slate-400 italic">No reports pending generation.</p>
              ) : (
                ordersPendingReports.map((order) => (
                  <div key={order.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
                    <div>
                      <span className="text-sm font-bold text-slate-900">{order.orderNumber}</span>
                      <p className="text-xs text-slate-700 font-semibold mt-0.5">
                        {order.patient.firstName} {order.patient.lastName}
                      </p>
                    </div>
                    <Link
                      href={`/reports`}
                      className="rounded-md bg-teal-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-800"
                    >
                      View Reports List
                    </Link>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Analytics & Activities */}
        <div className="space-y-6">
          {/* Top Doctors */}
          <div className="rounded-lg border border-slate-200 bg-white shadow-xs p-4">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-3">
              Top Referring Doctors
            </h3>
            <div className="space-y-3">
              {formattedDoctors.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No referrals recorded.</p>
              ) : (
                formattedDoctors.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between text-xs border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                    <div>
                      <p className="font-bold text-slate-950">{doc.name}</p>
                      <p className="text-xxs text-slate-400 mt-0.5">{doc.specialty}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-teal-700"><Money amount={doc.revenue} /></p>
                      <p className="text-xxs text-slate-400 mt-0.5">{doc.patientsCount} patients</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Audit Logs */}
          <div className="rounded-lg border border-slate-200 bg-white shadow-xs p-4">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-3">
              Recent Lab Activities
            </h3>
            <div className="space-y-4">
              {recentLogs.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No recent activities.</p>
              ) : (
                recentLogs.map((log) => (
                  <div key={log.id} className="text-xxs text-slate-600 border-l-2 border-slate-200 pl-3">
                    <p className="font-bold text-slate-900">
                      {log.action}: {log.entityType} ({log.entityId.slice(-6)})
                    </p>
                    <p className="text-slate-400 mt-0.5">
                      By {log.actor?.name || "System"} • {new Date(log.createdAt).toLocaleTimeString()}
                    </p>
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
