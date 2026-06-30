"use client";

import React, { useState, useTransition } from "react";
import { loginAdmin } from "../../../server/actions/auth";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError("Please fill in all fields.");
      return;
    }

    startTransition(async () => {
      try {
        const res = await loginAdmin({ email, password });
        if (res.success) {
          router.push("/dashboard");
          router.refresh();
        } else {
          setError(res.error || "Login failed");
        }
      } catch (err: any) {
        setError(err.message || "An unexpected error occurred.");
      }
    });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-8 bg-white p-8 rounded-xl shadow-md border border-slate-200">
        <div>
          {/* Logo / Icon */}
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-teal-700 text-white font-bold text-xl shadow-sm">
            Ag
          </div>
          <h2 className="mt-6 text-center text-2xl font-bold tracking-tight text-slate-900">
            Sign in to LabCRM
          </h2>
          <p className="mt-2 text-center text-sm text-slate-600 font-medium">
            Clinical Lab Management & Reporting OS
          </p>
        </div>

        {error && (
          <div className="rounded-md bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700 font-semibold">
            {error}
          </div>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4 rounded-md">
            <div>
              <label htmlFor="email-address" className="block text-sm font-semibold text-slate-700">
                Email address
              </label>
              <input
                id="email-address"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-teal-500 focus:ring-teal-500 sm:text-sm outline-none"
                placeholder="admin@labcrm.local"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-slate-700">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-teal-500 focus:ring-teal-500 sm:text-sm outline-none"
                placeholder="••••••••"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={isPending}
              className="group relative flex w-full justify-center rounded-md bg-teal-700 px-3 py-2 text-sm font-bold text-white hover:bg-teal-850 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 disabled:opacity-50 cursor-pointer"
            >
              {isPending ? "Signing in..." : "Sign in"}
            </button>
          </div>
        </form>

        <div className="mt-4 border-t border-slate-200 pt-4 text-center">
          <p className="text-xs text-slate-500 font-medium">
            Demo Credentials: <span className="font-semibold text-slate-700">admin@labcrm.local</span> / <span className="font-semibold text-slate-700">Admin@123</span>
          </p>
        </div>
      </div>
    </div>
  );
}
