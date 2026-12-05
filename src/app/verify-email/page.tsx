"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, MailCheck } from "lucide-react";

function VerifyEmailInner() {
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get("token") || "";
  const [token, setToken] = useState(tokenFromUrl);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const verify = async (tok: string) => {
    setError(null);
    setMsg(null);
    const res = await fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: tok }),
    });
    const data = await res.json();
    if (res.ok) setMsg(data.message);
    else setError(data.error);
  };

  useEffect(() => {
    if (tokenFromUrl) verify(tokenFromUrl);
  }, [tokenFromUrl]);

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="card-elevated rounded-3xl p-6 sm:p-8 space-y-5 text-center">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-[#0284c7] text-white flex items-center justify-center">
          <MailCheck className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold">Verify Your Email</h1>

        {msg && (
          <div className="flex items-center justify-center gap-2 text-sm text-emerald-700 bg-emerald-50 p-3 rounded-xl">
            <CheckCircle2 className="w-4 h-4" />
            <span>{msg}</span>
          </div>
        )}
        {error && (
          <div className="text-sm text-rose-600 bg-rose-50 p-3 rounded-xl">{error}</div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            verify(token);
          }}
          className="space-y-3"
        >
          <input
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste verification token..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#1b4332] text-white font-semibold text-sm cursor-pointer"
          >
            Verify Email
          </button>
        </form>

        <Link href="/dashboard" className="text-xs text-[#0284c7] underline block">
          Continue to Dashboard
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center">Verifying...</div>}>
      <VerifyEmailInner />
    </Suspense>
  );
}
