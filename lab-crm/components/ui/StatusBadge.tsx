import React from "react";
import { Badge } from "./Badge";

export function StatusBadge({ status }: { status: string }) {
  let classes = "bg-slate-100 text-slate-800 border border-slate-200";

  switch (status) {
    // Order Status
    case "DRAFT":
      classes = "bg-slate-100 text-slate-600 border border-slate-200";
      break;
    case "SAMPLE_COLLECTED":
      classes = "bg-sky-50 text-sky-700 border border-sky-200";
      break;
    case "IN_PROGRESS":
      classes = "bg-amber-50 text-amber-700 border border-amber-200";
      break;
    case "RESULTS_READY":
      classes = "bg-teal-50 text-teal-700 border border-teal-200";
      break;
    case "REPORT_GENERATED":
      classes = "bg-indigo-50 text-indigo-700 border border-indigo-200";
      break;
    case "DELIVERED":
      classes = "bg-emerald-50 text-emerald-700 border border-emerald-200";
      break;
    case "CANCELLED":
      classes = "bg-rose-50 text-rose-700 border border-rose-200";
      break;

    // Sample Status
    case "NOT_COLLECTED":
      classes = "bg-rose-50 text-rose-700 border border-rose-100";
      break;
    case "COLLECTED":
      classes = "bg-sky-50 text-sky-700 border border-sky-100";
      break;
    case "RECEIVED":
      classes = "bg-emerald-50 text-emerald-700 border border-emerald-100";
      break;
    case "REJECTED":
      classes = "bg-red-100 text-red-800 border border-red-200";
      break;

    // Result Status
    case "READY":
      classes = "bg-teal-50 text-teal-700 border border-teal-200";
      break;
    case "FINALIZED":
      classes = "bg-emerald-50 text-emerald-700 border border-emerald-200";
      break;
    case "AMENDED":
      classes = "bg-violet-50 text-violet-700 border border-violet-200";
      break;

    // Invoice Status
    case "ISSUED":
      classes = "bg-amber-50 text-amber-700 border border-amber-200";
      break;
    case "PARTIALLY_PAID":
      classes = "bg-blue-50 text-blue-700 border border-blue-200";
      break;
    case "PAID":
      classes = "bg-emerald-50 text-emerald-700 border border-emerald-200";
      break;
    case "VOID":
      classes = "bg-rose-50 text-rose-600 border border-rose-200";
      break;

    // Report Status
    case "GENERATING":
      classes = "bg-slate-100 text-slate-600 border border-slate-200 animate-pulse";
      break;
    case "GENERATED":
      classes = "bg-emerald-50 text-emerald-700 border border-emerald-200";
      break;
    case "REVOKED":
      classes = "bg-rose-100 text-rose-800 border border-rose-200";
      break;
    case "FAILED":
      classes = "bg-red-50 text-red-700 border border-red-200";
      break;
  }

  return (
    <Badge className={classes}>
      {status.replace("_", " ")}
    </Badge>
  );
}
