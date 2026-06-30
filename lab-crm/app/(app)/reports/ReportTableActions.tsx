"use client";

import React, { useTransition } from "react";
import { generateReport } from "../../../server/actions/reports";
import { Button } from "../../../components/ui/Button";

export function ReportTableActions({
  actionType,
  orderId
}: {
  actionType: "GENERATE";
  orderId: string;
}) {
  const [isPending, startTransition] = useTransition();

  const handleGenerate = () => {
    startTransition(async () => {
      try {
        await generateReport(orderId);
      } catch (err: any) {
        alert(err.message || "Failed to generate report");
      }
    });
  };

  return (
    <div>
      {actionType === "GENERATE" && (
        <Button
          variant="teal"
          size="sm"
          loading={isPending}
          onClick={handleGenerate}
        >
          Compile PDF Report
        </Button>
      )}
    </div>
  );
}
