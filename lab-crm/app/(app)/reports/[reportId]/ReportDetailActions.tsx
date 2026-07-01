"use client";

import React, { useState, useTransition } from "react";
import { generateReport, createShareLink, revokeShareLink, markReportDelivered, deleteReport } from "../../../../server/actions/reports";
import { Button } from "../../../../components/ui/Button";

export function ReportDetailActions({ report }: { report: any }) {
  const [isPending, startTransition] = useTransition();
  const [copied, setCopied] = useState(false);
  const [generatedLinkUrl, setGeneratedLinkUrl] = useState<string | null>(null);

  const handleRegenerate = () => {
    if (confirm("Confirm PDF Regeneration? This compiles the PDF using the current results and increments the report version. Existing share links will remain valid if not expired.")) {
      startTransition(async () => {
        try {
          await generateReport(report.orderId);
          alert("Report regenerated successfully.");
        } catch (err: any) {
          alert(err.message || "Failed to regenerate report");
        }
      });
    }
  };

  const handleDeliver = () => {
    if (confirm("Mark as Delivered? This advances both the report and the lab order status to DELIVERED.")) {
      startTransition(async () => {
        try {
          await markReportDelivered(report.id);
        } catch (err: any) {
          alert(err.message || "Failed to mark as delivered");
        }
      });
    }
  };

  const handleCreateShare = () => {
    startTransition(async () => {
      try {
        const res = await createShareLink(report.id);
        const url = `${window.location.origin}/api/share/reports/${res.rawToken}`;
        setGeneratedLinkUrl(url);
        
        // Copy to clipboard
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      } catch (err: any) {
        alert(err.message || "Failed to create share link");
      }
    });
  };

  const handleRevoke = (linkId: string) => {
    if (confirm("Are you sure you want to revoke this share link? Access will be immediately blocked for public views.")) {
      startTransition(async () => {
        try {
          await revokeShareLink(linkId);
          if (generatedLinkUrl && generatedLinkUrl.includes(linkId)) {
            setGeneratedLinkUrl(null);
          }
        } catch (err: any) {
          alert(err.message || "Failed to revoke link");
        }
      });
    }
  };

  const handleDeleteReport = () => {
    if (confirm("Are you sure you want to delete this report? This will delete the PDF and the report records, and revert the order status back to RESULTS_READY.")) {
      startTransition(async () => {
        try {
          await deleteReport(report.id);
          alert("Report deleted successfully.");
          window.location.href = "/reports";
        } catch (err: any) {
          alert(err.message || "Failed to delete report");
        }
      });
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {/* 1. Core Actions */}
      <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide border-b border-slate-100 pb-2">
          Report Actions
        </h3>
        
        <div className="flex flex-col gap-2">
          {report.status !== "FAILED" && (
            <a
              href={`/api/reports/${report.id}/download`}
              className="inline-flex items-center justify-center rounded-md bg-teal-700 px-4 py-2 font-bold text-white hover:bg-teal-850 shadow-sm text-center cursor-pointer"
            >
              Download PDF Report
            </a>
          )}
          
          {report.status !== "DELIVERED" && report.status !== "FAILED" && (
            <Button
              variant="teal"
              loading={isPending}
              onClick={handleDeliver}
            >
              Mark Report Delivered
            </Button>
          )}

          <Button
            variant="secondary"
            loading={isPending}
            onClick={handleRegenerate}
          >
            Regenerate/Amend PDF
          </Button>

          <Button
            variant="danger"
            loading={isPending}
            onClick={handleDeleteReport}
            className="w-full mt-1"
          >
            Delete Report Document
          </Button>
        </div>
      </div>

      {/* 2. Sharing & Token manager */}
      <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide border-b border-slate-100 pb-2">
          Public Secure Share Links
        </h3>
        
        {report.status !== "FAILED" ? (
          <div>
            <Button
              variant="primary"
              loading={isPending}
              onClick={handleCreateShare}
              className="w-full"
            >
              Generate & Copy Share Link
            </Button>

            {generatedLinkUrl && (
              <div className="mt-3 bg-emerald-50 border border-emerald-250 p-2.5 rounded text-xxs break-all font-mono text-emerald-800">
                <p className="font-bold text-emerald-950 mb-1">
                  {copied ? "✓ Copied to clipboard:" : "Link URL (Click copy again to copy):"}
                </p>
                <span
                  onClick={async () => {
                    await navigator.clipboard.writeText(generatedLinkUrl);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="cursor-pointer hover:underline text-xxs leading-relaxed font-bold block"
                >
                  {generatedLinkUrl}
                </span>
              </div>
            )}
          </div>
        ) : (
          <p className="text-slate-400 italic">Cannot share a failed report compilation.</p>
        )}

        {/* Existing Share links */}
        <div className="space-y-3">
          <h4 className="font-bold text-slate-700 uppercase tracking-wider text-xxs">
            Existing Share Links
          </h4>
          
          {report.shareLinks.length === 0 ? (
            <p className="text-slate-400 italic text-xxs">No share links generated.</p>
          ) : (
            <div className="space-y-2">
              {report.shareLinks.map((link: any) => (
                <div
                  key={link.id}
                  className={`p-2.5 rounded border text-xxs flex items-center justify-between ${
                    link.revokedAt
                      ? "bg-rose-50 border-rose-100 text-rose-600/70"
                      : link.expiresAt && new Date(link.expiresAt) < new Date()
                      ? "bg-amber-50 border-amber-100 text-amber-600/70"
                      : "bg-slate-50 border-slate-150 text-slate-750"
                  }`}
                >
                  <div>
                    <p className="font-mono font-bold">Token: {link.tokenPreview}</p>
                    <p className="text-slate-400 mt-0.5">
                      Access count: <span className="font-bold">{link.accessCount}</span>
                    </p>
                    <p className="text-slate-400">
                      Expires: {link.expiresAt ? new Date(link.expiresAt).toLocaleDateString() : "Never"}
                    </p>
                    {link.revokedAt && (
                      <p className="text-rose-700 font-bold mt-0.5">
                        Revoked on {new Date(link.revokedAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  
                  {!link.revokedAt && (
                    <button
                      onClick={() => handleRevoke(link.id)}
                      disabled={isPending}
                      className="text-rose-600 font-bold hover:underline cursor-pointer disabled:opacity-50 ml-2"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
