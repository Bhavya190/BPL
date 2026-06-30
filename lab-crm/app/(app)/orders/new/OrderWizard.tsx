"use client";

import React, { useState, useTransition } from "react";
import { createOrder } from "../../../../server/actions/orders";
import { useRouter } from "next/navigation";
import { PaymentMode } from "@prisma/client";
import { Money } from "../../../../components/ui/Money";

interface Patient {
  id: string;
  mrn: string;
  firstName: string;
  lastName: string;
}

interface Doctor {
  id: string;
  name: string;
}

interface Clinic {
  id: string;
  name: string;
}

interface Test {
  id: string;
  code: string;
  name: string;
  price: any; // Decimal type in Prisma
  category: string;
}

export function OrderWizard({
  patients,
  doctors,
  clinics,
  tests,
}: {
  patients: Patient[];
  doctors: Doctor[];
  clinics: Clinic[];
  tests: Test[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Wizard state
  const [patientId, setPatientId] = useState("");
  const [referralDoctorId, setReferralDoctorId] = useState("");
  const [clinicId, setClinicId] = useState("");
  const [selectedTestIds, setSelectedTestIds] = useState<string[]>([]);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [initialPayment, setInitialPayment] = useState(0);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>(PaymentMode.CASH);
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [internalNotes, setInternalNotes] = useState("");

  const [error, setError] = useState<string | null>(null);

  // Dynamic calculations
  const selectedTests = tests.filter((t) => selectedTestIds.includes(t.id));
  const subtotal = selectedTests.reduce((sum, t) => sum + Number(t.price), 0);
  const totalAmount = Math.max(0, subtotal - discountAmount);
  const dueAmount = Math.max(0, totalAmount - initialPayment);

  const handleTestToggle = (testId: string) => {
    setSelectedTestIds((prev) =>
      prev.includes(testId) ? prev.filter((id) => id !== testId) : [...prev, testId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!patientId) {
      setError("Please select a patient.");
      return;
    }

    if (selectedTestIds.length === 0) {
      setError("Please select at least one test.");
      return;
    }

    if (discountAmount > subtotal) {
      setError("Discount cannot be greater than the subtotal.");
      return;
    }

    if (initialPayment > totalAmount) {
      setError("Payment amount cannot exceed the total amount.");
      return;
    }

    startTransition(async () => {
      try {
        const order = await createOrder({
          patientId,
          referralDoctorId: referralDoctorId || null,
          clinicId: clinicId || null,
          testIds: selectedTestIds,
          clinicalNotes: clinicalNotes || null,
          internalNotes: internalNotes || null,
          discountAmount,
          initialPayment,
          paymentMode,
        });

        router.push(`/orders/${order.id}`);
        router.refresh();
      } catch (err: any) {
        setError(err.message || "Failed to create order");
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 text-xs sm:text-sm">
      {error && (
        <div className="rounded-md bg-rose-50 border border-rose-200 p-4 text-rose-700 font-semibold">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Step 1 & 2: Patient & Referral Selection */}
        <div className="space-y-5">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-1.5">
            1. Patient & Referral Details
          </h3>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Select Patient *</label>
            <select
              value={patientId}
              required
              onChange={(e) => setPatientId(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 bg-white text-slate-900 outline-none focus:border-teal-500 text-xs"
            >
              <option value="">-- Choose Patient --</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.firstName} {p.lastName} ({p.mrn})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Referral Doctor</label>
              <select
                value={referralDoctorId}
                onChange={(e) => setReferralDoctorId(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 bg-white text-slate-900 outline-none focus:border-teal-500 text-xs"
              >
                <option value="">Self / Walk-in</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Partner Clinic</label>
              <select
                value={clinicId}
                onChange={(e) => setClinicId(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 bg-white text-slate-900 outline-none focus:border-teal-500 text-xs"
              >
                <option value="">Direct / Walk-in</option>
                {clinics.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Clinical Notes (for report)</label>
              <textarea
                value={clinicalNotes}
                onChange={(e) => setClinicalNotes(e.target.value)}
                rows={2}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-slate-905 outline-none focus:border-teal-500 resize-none text-xs"
                placeholder="Symptoms, clinical queries..."
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Internal Notes (lab eyes only)</label>
              <textarea
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                rows={2}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-slate-905 outline-none focus:border-teal-500 resize-none text-xs"
                placeholder="Billing notes, instructions..."
              />
            </div>
          </div>
        </div>

        {/* Step 3: Test Catalog Selection */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-1.5">
            2. Select Investigations
          </h3>

          <div className="max-h-72 overflow-y-auto border border-slate-200 rounded-md p-3 divide-y divide-slate-100 bg-slate-50/50">
            {tests.map((test) => {
              const isChecked = selectedTestIds.includes(test.id);
              return (
                <label
                  key={test.id}
                  className={`flex items-center justify-between py-2 cursor-pointer transition-colors px-2 rounded ${
                    isChecked ? "bg-teal-50/70" : "hover:bg-slate-100"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleTestToggle(test.id)}
                      className="rounded text-teal-700 focus:ring-teal-500 h-4 w-4"
                    />
                    <div>
                      <span className="font-bold text-slate-900 text-xs font-mono">[{test.code}]</span>{" "}
                      <span className="text-slate-800 font-medium text-xs">{test.name}</span>
                      <p className="text-xxs text-slate-400 mt-0.5">{test.category}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-slate-800">
                    <Money amount={test.price} />
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      {/* Step 4: Billing Summary & Actions */}
      <div className="border-t border-slate-200 pt-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide pb-1">
          3. Billing & Payment Collections
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 bg-slate-50 p-4 rounded-lg border border-slate-200 text-xs">
          <div className="space-y-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Discount Amount (INR)</label>
              <input
                type="number"
                min="0"
                value={discountAmount || ""}
                onChange={(e) => setDiscountAmount(Number(e.target.value))}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Initial Payment (INR)</label>
              <input
                type="number"
                min="0"
                value={initialPayment || ""}
                onChange={(e) => setInitialPayment(Number(e.target.value))}
                className="w-full rounded-md border border-slate-300 px-3 py-1.5 outline-none focus:border-teal-500"
              />
            </div>
            {initialPayment > 0 && (
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Payment Mode</label>
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 bg-white outline-none focus:border-teal-500"
                >
                  <option value={PaymentMode.CASH}>Cash</option>
                  <option value={PaymentMode.UPI}>UPI / QR</option>
                  <option value={PaymentMode.CARD}>Debit/Credit Card</option>
                  <option value={PaymentMode.BANK_TRANSFER}>Bank Transfer</option>
                  <option value={PaymentMode.CHEQUE}>Cheque</option>
                </select>
              </div>
            )}
          </div>

          <div className="md:col-span-2 flex flex-col justify-between border-l border-slate-200 pl-5">
            <div className="space-y-2 text-slate-700 text-sm">
              <div className="flex justify-between">
                <span>Subtotal (Investigation sum):</span>
                <span className="font-bold text-slate-900"><Money amount={subtotal} /></span>
              </div>
              <div className="flex justify-between">
                <span>Discount applied:</span>
                <span className="font-bold text-slate-900">- <Money amount={discountAmount} /></span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span>Net Total Billable:</span>
                <span className="font-bold text-slate-950"><Money amount={totalAmount} /></span>
              </div>
              <div className="flex justify-between text-teal-800">
                <span>Payment recorded today:</span>
                <span className="font-bold"><Money amount={initialPayment} /></span>
              </div>
              <div className="flex justify-between text-base font-black text-rose-800 border-t border-slate-200 pt-2">
                <span>Outstanding Balance Due:</span>
                <span><Money amount={dueAmount} /></span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="mt-5 w-full rounded-md bg-teal-700 py-3 font-bold text-white hover:bg-teal-850 transition-colors disabled:opacity-50 cursor-pointer shadow-sm text-sm"
            >
              {isPending ? "Generating Order..." : "Confirm & Create Lab Order"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
