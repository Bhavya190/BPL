"use client";

import React, { useState, useTransition } from "react";
import { updateSampleStatus, cancelOrder } from "../../../../server/actions/orders";
import { recordPayment } from "../../../../server/actions/payments";
import { SampleStatus, PaymentMode } from "@prisma/client";
import { Button } from "../../../../components/ui/Button";

export function OrderActions({ order }: { order: any }) {
  const [isPending, startTransition] = useTransition();
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>(PaymentMode.CASH);
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const handleStatusUpdate = (status: SampleStatus) => {
    if (confirm(`Do you want to update sample status to ${status}?`)) {
      startTransition(async () => {
        try {
          await updateSampleStatus(order.id, status);
        } catch (err: any) {
          alert(err.message || "Failed to update sample status");
        }
      });
    }
  };

  const handleCancel = () => {
    if (confirm("Are you sure you want to cancel this order? This will also void the associated invoice. This action is irreversible.")) {
      startTransition(async () => {
        try {
          await cancelOrder(order.id);
        } catch (err: any) {
          alert(err.message || "Failed to cancel order");
        }
      });
    }
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError(null);

    const amt = parseFloat(paymentAmount);
    if (isNaN(amt) || amt <= 0) {
      setPaymentError("Please enter a valid amount.");
      return;
    }

    if (amt > Number(order.invoice?.dueAmount || 0)) {
      setPaymentError(`Payment exceeds outstanding dues of ${order.invoice?.dueAmount}`);
      return;
    }

    startTransition(async () => {
      try {
        await recordPayment({
          invoiceId: order.invoice.id,
          amount: amt,
          mode: paymentMode,
          reference: reference || null,
          note: note || null
        });

        // Reset
        setPaymentAmount("");
        setReference("");
        setNote("");
        setShowPaymentForm(false);
      } catch (err: any) {
        setPaymentError(err.message || "Failed to record payment");
      }
    });
  };

  const due = Number(order.invoice?.dueAmount || 0);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      {/* Sample Status Triggers */}
      {order.status !== "CANCELLED" && (
        <div className="flex gap-2 flex-wrap">
          {order.sampleStatus === "NOT_COLLECTED" && (
            <Button
              variant="teal"
              size="sm"
              loading={isPending}
              onClick={() => handleStatusUpdate(SampleStatus.COLLECTED)}
            >
              Collect Sample
            </Button>
          )}
          
          {order.sampleStatus === "COLLECTED" && (
            <Button
              variant="teal"
              size="sm"
              loading={isPending}
              onClick={() => handleStatusUpdate(SampleStatus.RECEIVED)}
            >
              Receive Sample (Start Testing)
            </Button>
          )}

          {due > 0 && order.invoice?.status !== "VOID" && (
            <Button
              variant="primary"
              size="sm"
              loading={isPending}
              onClick={() => setShowPaymentForm(!showPaymentForm)}
            >
              {showPaymentForm ? "Cancel Payment" : "Record Payment"}
            </Button>
          )}

          {order.status !== "DELIVERED" && order.status !== "REPORT_GENERATED" && (
            <Button
              variant="danger"
              size="sm"
              loading={isPending}
              onClick={handleCancel}
            >
              Cancel Order
            </Button>
          )}
        </div>
      )}

      {/* Slide-out or Dropdown Payment Form */}
      {showPaymentForm && (
        <div className="absolute right-4 top-40 z-30 w-80 rounded-lg border border-slate-200 bg-white p-4 shadow-lg text-xs space-y-3">
          <h4 className="font-bold text-slate-800 border-b border-slate-100 pb-1.5 uppercase">
            Record Collected Payment
          </h4>
          
          {paymentError && (
            <div className="rounded bg-rose-50 border border-rose-200 p-2 text-rose-700 font-semibold">
              {paymentError}
            </div>
          )}

          <form onSubmit={handlePaymentSubmit} className="space-y-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-0.5">Amount *</label>
              <input
                type="number"
                step="0.01"
                required
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                className="w-full rounded border border-slate-300 px-2 py-1 outline-none focus:border-teal-500 font-mono font-bold"
                placeholder={due.toFixed(2)}
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-0.5">Mode *</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                className="w-full rounded border border-slate-300 px-2 py-1 bg-white outline-none focus:border-teal-500"
              >
                <option value={PaymentMode.CASH}>Cash</option>
                <option value={PaymentMode.UPI}>UPI / QR</option>
                <option value={PaymentMode.CARD}>Debit/Credit Card</option>
                <option value={PaymentMode.BANK_TRANSFER}>Bank Transfer</option>
                <option value={PaymentMode.CHEQUE}>Cheque</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-0.5">Reference (Tx ID / Cheque No)</label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                className="w-full rounded border border-slate-300 px-2 py-1 outline-none focus:border-teal-500"
                placeholder="e.g. UPI12345678"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-0.5">Note</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded border border-slate-300 px-2 py-1 outline-none focus:border-teal-500"
                placeholder="e.g. Cleared dues"
              />
            </div>

            <Button
              type="submit"
              variant="teal"
              size="sm"
              loading={isPending}
              className="w-full"
            >
              Submit Payment
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
