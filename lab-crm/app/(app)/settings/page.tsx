import React from "react";
import { getSettings } from "../../../lib/settings/store";
import { SettingsForms } from "./SettingsForms";

export const revalidate = 0; // Dynamic server component

export default async function SettingsPage() {
  const settings = getSettings();

  const storageConfig = {
    provider: process.env.STORAGE_PROVIDER || "local-object",
    bucket: process.env.LOCAL_OBJECT_BUCKET || "lab-files",
    endpoint: process.env.LOCAL_OBJECT_ENDPOINT || "http://localhost:9000",
    region: process.env.LOCAL_OBJECT_REGION || "us-east-1"
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Application Settings</h2>
        <p className="text-sm text-slate-500 font-medium">Configure lab details, report layouts, signatures, and check storage health</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SettingsForms initialSettings={settings} storageConfig={storageConfig} />
      </div>
    </div>
  );
}
