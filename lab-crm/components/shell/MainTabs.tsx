"use strict";
"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { name: "Dashboard", href: "/dashboard" },
  { name: "Patients", href: "/patients" },
  { name: "Doctors", href: "/doctors" },
  { name: "Clinics", href: "/clinics" },
  { name: "Tests", href: "/tests" },
  { name: "Orders", href: "/orders" },
  { name: "Results", href: "/results" },
  { name: "Reports", href: "/reports" },
  { name: "Revenue", href: "/revenue" },
  { name: "Settings", href: "/settings" }
];

export function MainTabs() {
  const pathname = usePathname();

  return (
    <div className="border-b border-slate-200 bg-slate-50/50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav className="-mb-px flex space-x-8 overflow-x-auto py-2" aria-label="Tabs">
          {tabs.map((tab) => {
            // Check if current route starts with tab href (e.g. /patients/new matches /patients)
            const isActive = tab.href === "/dashboard" 
              ? pathname === "/dashboard" || pathname === "/"
              : pathname.startsWith(tab.href);

            return (
              <Link
                key={tab.name}
                href={tab.href}
                className={`whitespace-nowrap border-b-2 py-2 px-1 text-sm font-semibold transition-all ${
                  isActive
                    ? "border-teal-700 text-teal-700 font-bold"
                    : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700"
                }`}
              >
                {tab.name}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
