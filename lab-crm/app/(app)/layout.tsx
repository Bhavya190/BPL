import React from "react";
import { requireAdmin } from "../../lib/auth/require-admin";
import { AppTopHeader } from "../../components/shell/AppTopHeader";
import { MainTabs } from "../../components/shell/MainTabs";
import { ContentCanvas } from "../../components/shell/ContentCanvas";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AppTopHeader userName={session.name} />
      <MainTabs />
      <div className="flex-1 bg-slate-50">
        <ContentCanvas>{children}</ContentCanvas>
      </div>
    </div>
  );
}
