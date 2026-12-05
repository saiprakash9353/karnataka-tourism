import React from "react";
import Link from "next/link";
import { Award, Leaf, Lock, ShieldCheck, Users } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="text-center space-y-4">
        <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-[#1b4332] dark:text-emerald-300 text-xs font-bold uppercase tracking-wider">
          <Leaf className="w-4 h-4" />
          <span>Community-First Sustainable Tourism</span>
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-[#1b4332] dark:text-emerald-300">
          Connecting Travelers with Living Local Heritage
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
          NammaGram unites tourists, rural communities, homestay owners, local artisans, verified guides, and transparent governance in one secure ecosystem.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card-elevated rounded-2xl p-6 space-y-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-[#1b4332] dark:text-emerald-300">
            <Leaf className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold">Eco-Tourism & Conservation Pledge</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Every destination carries an Eco-Rating, accessibility guidance, and local stewardship guidelines to prevent overtourism and keep plastic out of fragile watersheds.
          </p>
        </div>

        <div className="card-elevated rounded-2xl p-6 space-y-3">
          <div className="w-11 h-11 rounded-xl bg-sky-100 dark:bg-sky-900/50 flex items-center justify-center text-[#0284c7]">
            <Award className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold">Community Contribution Score</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Community members earn Contribution Points whenever their hidden gems, cultural traditions, or verified updates are approved—unlocking Local Explorer, Community Steward, and Heritage Guardian badges.
          </p>
        </div>

        <div className="card-elevated rounded-2xl p-6 space-y-3">
          <div className="w-11 h-11 rounded-xl bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center text-amber-700 dark:text-amber-300">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold">Strict Device Media Privacy Rules</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            We never access your device gallery, camera, or files automatically. Uploads require your explicit permission before selecting specific files, and you may deny or revoke permission at any moment.
          </p>
        </div>

        <div className="card-elevated rounded-2xl p-6 space-y-3">
          <div className="w-11 h-11 rounded-xl bg-purple-100 dark:bg-purple-900/50 flex items-center justify-center text-purple-700 dark:text-purple-300">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold">Verified Local Providers & Safety</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Businesses submit verification documents and guides undergo moderation before receiving the Verified Badge. Every API enforces server-side RBAC and granular permissions.
          </p>
        </div>
      </div>

      <div className="rounded-3xl bg-[#1b4332] text-white p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 font-bold text-lg">
            <Users className="w-5 h-5 text-sky-300" />
            <span>Ready to contribute or explore responsibly?</span>
          </div>
          <p className="text-sm text-emerald-100">
            Join as a Tourist, Local Community Member, Business Owner, or Tourism Guide.
          </p>
        </div>
        <Link
          href="/signup"
          className="px-5 py-3 rounded-xl bg-white text-[#1b4332] font-bold text-sm hover:bg-emerald-50"
        >
          Create Your Account
        </Link>
      </div>
    </div>
  );
}
