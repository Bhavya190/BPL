"use client";

import React, { useTransition } from "react";
import { logoutAdmin } from "../../server/actions/auth";
import { useRouter } from "next/navigation";

export function AppTopHeader({ userName }: { userName: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleLogout = async () => {
    if (confirm("Are you sure you want to log out?")) {
      startTransition(async () => {
        await logoutAdmin();
        router.push("/login");
        router.refresh();
      });
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-700 text-white font-bold text-lg shadow-sm">
            Ag
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 tracking-tight">
              ANTIGRAVITY LABS
            </h1>
            <p className="text-xxs text-slate-500 font-medium tracking-wider uppercase">
              Clinical Operating System
            </p>
          </div>
        </div>

        {/* User profile & actions */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-sm font-semibold text-slate-800">{userName}</span>
            <span className="text-xxs font-medium text-teal-600 uppercase tracking-wider">
              Administrator
            </span>
          </div>

          <div className="h-8 w-px bg-slate-200" />

          <button
            onClick={handleLogout}
            disabled={isPending}
            className="inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors border border-transparent hover:border-rose-200 disabled:opacity-50"
          >
            {isPending ? "Logging out..." : "Logout"}
          </button>
        </div>
      </div>
    </header>
  );
}
