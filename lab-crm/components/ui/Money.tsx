import React from "react";

export function Money({ amount }: { amount: number | string | any }) {
  const num = typeof amount === "number" ? amount : parseFloat(amount || "0");
  const formatted = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(num);

  return <span className="font-mono text-slate-800 font-semibold">{formatted}</span>;
}
