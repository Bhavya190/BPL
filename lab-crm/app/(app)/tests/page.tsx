import React from "react";
import prisma from "../../../lib/db/prisma";
import { TestsClient } from "./TestsClient";

export const revalidate = 0; // Dynamic server component

export default async function TestsPage() {
  const tests = await prisma.test.findMany({
    where: { deletedAt: null },
    orderBy: { category: "asc" }
  });

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Investigation Catalog</h2>
        <p className="text-sm text-slate-500 font-medium">Manage pathology tests, pricing models, and reference ranges</p>
      </div>

      <TestsClient tests={tests} />
    </div>
  );
}
