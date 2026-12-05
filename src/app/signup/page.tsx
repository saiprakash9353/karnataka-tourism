"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Lock, ShieldCheck, UserPlus } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function SignupPage() {
  const { refreshAuth } = useApp();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [userType, setUserType] = useState("TOURIST");
  const [profilePictureUrl, setProfilePictureUrl] = useState("");
  const [consentChecked, setConsentChecked] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [verifyLink, setVerifyLink] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          password,
          userType,
          profilePictureUrl: consentChecked ? profilePictureUrl || null : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
      } else {
        await refreshAuth();
        setVerifyLink(data.verificationLink || null);
        setTimeout(() => {
          router.push(userType === "BUSINESS_OWNER" ? "/business/dashboard" : "/dashboard");
        }, 1600);
      }
    } catch {
      setError("Network error during registration.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="card-elevated rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1 text-center">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#1b4332] text-white flex items-center justify-center mb-2">
            <UserPlus className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1b4332] dark:text-emerald-300">
            Join NammaGram Community
          </h1>
          <p className="text-xs text-slate-500">
            Connect as a Tourist, Local Community Member, Business Owner, or Guide.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold block mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Ananya Rao"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#2d6a4f]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#2d6a4f]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98450 00000"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#2d6a4f]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1">Account Type (Role)</label>
            <select
              value={userType}
              onChange={(e) => setUserType(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-[#2d6a4f]"
            >
              <option value="TOURIST">Tourist (Explore, Save, Plan & Review)</option>
              <option value="COMMUNITY_MEMBER">Local Community Member (Add Gems & Festivals)</option>
              <option value="BUSINESS_OWNER">Local Business Owner (Homestay, Shop, Dining)</option>
              <option value="GUIDE">Tourism Guide (Guided Tours & Bookings)</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold block mb-1">
              Password (min 8 chars, 1 uppercase, 1 number)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#2d6a4f]"
            />
          </div>

          {/* Optional Profile Picture with Explicit Permission */}
          <div className="rounded-xl bg-[#f5efe6]/70 dark:bg-slate-800/70 p-3.5 space-y-2 border border-emerald-900/10">
            <label className="flex items-start gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                <strong>Optional Profile Picture:</strong> I choose to provide an avatar URL or upload a selected photo in my Profile later. (We never access device files automatically.)
              </span>
            </label>
            {consentChecked && (
              <input
                type="url"
                value={profilePictureUrl}
                onChange={(e) => setProfilePictureUrl(e.target.value)}
                placeholder="https://... (or upload from device in Profile)"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
              />
            )}
          </div>

          {error && (
            <div className="text-xs text-rose-600 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl p-3">
              {error}
            </div>
          )}

          {verifyLink && (
            <div className="text-xs text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 rounded-xl p-3 space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Account created! Redirecting...</span>
              </div>
              <div>
                Verify email link:{" "}
                <Link href={verifyLink} className="underline font-semibold">
                  Click to verify email
                </Link>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] disabled:opacity-60 text-white font-semibold text-sm cursor-pointer transition-colors"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-200 dark:border-slate-800">
          <span>
            Already registered?{" "}
            <Link href="/login" className="text-[#0284c7] font-semibold hover:underline">
              Sign In
            </Link>
          </span>
          <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Scrypt & RBAC Protected</span>
          </span>
        </div>

        <div className="text-[11px] text-center text-slate-400 flex items-center justify-center gap-1">
          <Lock className="w-3 h-3" />
          <span>Platform Owner accounts cannot be created via public signup.</span>
        </div>
      </div>
    </div>
  );
}
