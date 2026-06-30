"use client";

import React, { useState, useTransition } from "react";
import { updateLabProfile, updateReportTemplate, checkStorageHealth } from "../../../server/actions/settings";
import { Button } from "../../../components/ui/Button";

export function SettingsForms({
  initialSettings,
  storageConfig,
}: {
  initialSettings: any;
  storageConfig: any;
}) {
  const [isPending, startTransition] = useTransition();

  // Lab Profile state
  const [labName, setLabName] = useState(initialSettings.labProfile.name);
  const [labAddress, setLabAddress] = useState(initialSettings.labProfile.address);
  const [labPhone, setLabPhone] = useState(initialSettings.labProfile.phone);
  const [labEmail, setLabEmail] = useState(initialSettings.labProfile.email);
  const [profileSuccess, setProfileSuccess] = useState(false);

  // Template state
  const [headerText, setHeaderText] = useState(initialSettings.template.headerText);
  const [footerText, setFooterText] = useState(initialSettings.template.footerText);
  const [signatureText, setSignatureText] = useState(initialSettings.template.signatureText);
  const [templateSuccess, setTemplateSuccess] = useState(false);

  // Health check state
  const [healthStatus, setHealthStatus] = useState<{ success: boolean; message: string } | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSuccess(false);
    startTransition(async () => {
      try {
        await updateLabProfile({
          name: labName,
          address: labAddress,
          phone: labPhone,
          email: labEmail,
        });
        setProfileSuccess(true);
        setTimeout(() => setProfileSuccess(false), 3000);
      } catch (err) {
        alert("Failed to update lab profile");
      }
    });
  };

  const handleTemplateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTemplateSuccess(false);
    startTransition(async () => {
      try {
        await updateReportTemplate({
          headerText,
          footerText,
          signatureText,
        });
        setTemplateSuccess(true);
        setTimeout(() => setTemplateSuccess(false), 3000);
      } catch (err) {
        alert("Failed to update template settings");
      }
    });
  };

  const runHealthCheck = async () => {
    setCheckingHealth(true);
    setHealthStatus(null);
    try {
      const res = await checkStorageHealth();
      setHealthStatus({ success: res.success, message: res.message });
    } catch (err: any) {
      setHealthStatus({ success: false, message: err.message || "Connection health check failed" });
    } finally {
      setCheckingHealth(false);
    }
  };

  return (
    <>
      {/* Column 1: Config Forms */}
      <div className="space-y-6">
        {/* Lab Profile Form */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-4">
            Lab Operator Profile
          </h3>
          {profileSuccess && (
            <div className="rounded bg-emerald-50 border border-emerald-250 p-2 text-xxs text-emerald-700 font-semibold mb-3">
              ✓ Lab profile updated successfully!
            </div>
          )}
          <form onSubmit={handleProfileSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-655 mb-1">Laboratory Name</label>
              <input
                type="text"
                required
                value={labName}
                onChange={(e) => setLabName(e.target.value)}
                className="w-full rounded border border-slate-300 px-3.5 py-2 outline-none focus:border-teal-500 font-semibold text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-655 mb-1">Physical Address</label>
              <input
                type="text"
                required
                value={labAddress}
                onChange={(e) => setLabAddress(e.target.value)}
                className="w-full rounded border border-slate-300 px-3.5 py-2 outline-none focus:border-teal-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-655 mb-1">Contact Phone</label>
                <input
                  type="text"
                  required
                  value={labPhone}
                  onChange={(e) => setLabPhone(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3.5 py-2 outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-655 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={labEmail}
                  onChange={(e) => setLabEmail(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3.5 py-2 outline-none focus:border-teal-500"
                />
              </div>
            </div>
            <Button type="submit" variant="teal" size="sm" loading={isPending}>
              Save Profile Details
            </Button>
          </form>
        </div>

        {/* Report Template settings */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-4">
            Report Template Configuration
          </h3>
          {templateSuccess && (
            <div className="rounded bg-emerald-50 border border-emerald-255 p-2 text-xxs text-emerald-700 font-semibold mb-3">
              ✓ PDF layout template updated!
            </div>
          )}
          <form onSubmit={handleTemplateSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-655 mb-1">Header Accent Text</label>
              <input
                type="text"
                required
                value={headerText}
                onChange={(e) => setHeaderText(e.target.value)}
                className="w-full rounded border border-slate-300 px-3.5 py-2 outline-none focus:border-teal-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-655 mb-1">Footer Disclaimer Text</label>
              <textarea
                required
                rows={2}
                value={footerText}
                onChange={(e) => setFooterText(e.target.value)}
                className="w-full rounded border border-slate-300 px-3.5 py-2 outline-none focus:border-teal-500 resize-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-655 mb-1">Authorized Signature Line</label>
              <input
                type="text"
                required
                value={signatureText}
                onChange={(e) => setSignatureText(e.target.value)}
                className="w-full rounded border border-slate-300 px-3.5 py-2 outline-none focus:border-teal-500 font-semibold text-slate-900"
                placeholder="Dr. Rajesh Varma, MD"
              />
            </div>
            <Button type="submit" variant="teal" size="sm" loading={isPending}>
              Save Template Settings
            </Button>
          </form>
        </div>
      </div>

      {/* Column 2: Storage Status & Infrastructure */}
      <div className="space-y-6">
        {/* Storage status & connection health check */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2">
            Storage Engine Connection
          </h3>

          <div className="space-y-2.5 text-xs text-slate-600">
            <div className="flex justify-between border-b border-slate-100 pb-1.5">
              <span className="font-semibold text-slate-500">Provider:</span>
              <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded font-bold text-slate-700">
                {storageConfig.provider.toUpperCase()}
              </span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-1.5">
              <span className="font-semibold text-slate-500">Default S3 Bucket:</span>
              <span className="font-bold text-slate-800">{storageConfig.bucket}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-1.5">
              <span className="font-semibold text-slate-500">Endpoint Resolve:</span>
              <span className="font-mono text-slate-800 break-all">{storageConfig.endpoint}</span>
            </div>
            <div className="flex justify-between pb-1.5">
              <span className="font-semibold text-slate-500">Region:</span>
              <span className="font-bold text-slate-800">{storageConfig.region}</span>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-3">
            <Button
              onClick={runHealthCheck}
              loading={checkingHealth}
              variant="primary"
              className="w-full"
            >
              Run Storage Connection Health Check
            </Button>

            {healthStatus && (
              <div
                className={`rounded p-3 text-xxs font-bold ${
                  healthStatus.success
                    ? "bg-emerald-50 border border-emerald-250 text-emerald-800"
                    : "bg-rose-50 border border-rose-250 text-rose-800"
                }`}
              >
                <p className="mb-0.5">{healthStatus.success ? "✓ Online" : "✗ Offline / Error"}</p>
                <p className="font-normal text-xxs leading-relaxed font-mono">{healthStatus.message}</p>
              </div>
            )}
          </div>
        </div>

        {/* Database volume notes */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs text-xs space-y-2">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 mb-2">
            Local Storage Backups
          </h3>
          <p className="text-slate-500 leading-relaxed">
            Since LabCRM runs as a local-first system within your Docker environment, all data volumes are stored locally. Make sure to back up these directories regularly:
          </p>
          <div className="bg-slate-50 p-2.5 rounded border border-slate-150 font-mono text-xxs text-slate-655 space-y-1">
            <p>• PostgreSQL Database: <span className="font-bold text-slate-800">./lab-crm/.data/postgres</span></p>
            <p>• MinIO PDF Storage: <span className="font-bold text-slate-800">./lab-crm/.data/minio</span></p>
          </div>
          <p className="text-slate-400 text-xxs leading-relaxed">
            Note: Avoid deleting the <span className="font-mono">.data</span> folder when cleaning up files, as it contains all historical medical records, PDF files, and active admin session secrets.
          </p>
        </div>
      </div>
    </>
  );
}
