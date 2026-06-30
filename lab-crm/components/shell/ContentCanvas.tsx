import React from "react";

export function ContentCanvas({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 min-h-[calc(100vh-12rem)]">
        {children}
      </div>
    </main>
  );
}
