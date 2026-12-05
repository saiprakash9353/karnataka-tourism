import React from "react";
import { Award, BadgeCheck, Leaf, Sparkles } from "lucide-react";

export function VerifiedBadge({ label = "Verified Local Provider" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-100 dark:bg-sky-900/50 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800">
      <BadgeCheck className="w-3.5 h-3.5 text-[#0284c7]" />
      <span>{label}</span>
    </span>
  );
}

export function EcoBadge() {
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-900/50 text-[#1b4332] dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800">
      <Leaf className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
      <span>Eco-Certified</span>
    </span>
  );
}

export function HiddenGemBadge() {
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800">
      <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
      <span>Hidden Gem</span>
    </span>
  );
}

export function ContributionTierBadge({ score }: { score: number }) {
  const tier =
    score >= 300
      ? "Heritage Guardian"
      : score >= 150
      ? "Community Steward"
      : score >= 50
      ? "Local Explorer"
      : "New Contributor";
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#f5efe6] dark:bg-slate-800 text-[#1b4332] dark:text-emerald-300 border border-[#d4a373]/40">
      <Award className="w-3.5 h-3.5 text-[#d4a373]" />
      <span>
        {tier} ({score} pts)
      </span>
    </span>
  );
}
