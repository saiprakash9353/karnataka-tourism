"use client";

import React from "react";
import Link from "next/link";
import { PhoneCall, ShieldCheck, TreePine } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { t } from "@/lib/i18n";

export function Footer() {
  const { lang } = useApp();

  return (
    <footer className="bg-[#111827] text-slate-300 border-t border-emerald-900/30 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-lg">
            <div className="w-9 h-9 rounded-lg bg-[#2d6a4f] flex items-center justify-center">
              <TreePine className="w-5 h-5" />
            </div>
            <span>{t(lang, "brandName")}</span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">{t(lang, "footerMission")}</p>
          <div className="flex items-center gap-2 text-xs text-emerald-400 pt-1">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Zero private gallery scanning • Explicit upload consent</span>
          </div>
        </div>

        <div>
          <h3 className="text-white font-semibold mb-3 text-sm uppercase tracking-wider">Discover</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/explore" className="hover:text-sky-400 transition-colors">Explore & Heatmap</Link></li>
            <li><Link href="/destinations" className="hover:text-sky-400 transition-colors">Destinations & Hidden Gems</Link></li>
            <li><Link href="/businesses" className="hover:text-sky-400 transition-colors">Homestays & Marketplace</Link></li>
            <li><Link href="/guides" className="hover:text-sky-400 transition-colors">Verified Local Guides</Link></li>
            <li><Link href="/events" className="hover:text-sky-400 transition-colors">Festivals & Traditions</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-white font-semibold mb-3 text-sm uppercase tracking-wider">Community & Governance</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/signup" className="hover:text-sky-400 transition-colors">Join as Community / Business</Link></li>
            <li><Link href="/my-trips" className="hover:text-sky-400 transition-colors">Smart Travel Planner</Link></li>
            <li><Link href="/about" className="hover:text-sky-400 transition-colors">Eco-Tourism Pledge</Link></li>
            <li><Link href="/contact" className="hover:text-sky-400 transition-colors">Feedback & Suggestions</Link></li>
            <li><Link href="/admin/login" className="hover:text-amber-400 transition-colors">Owner Control Centre</Link></li>
          </ul>
        </div>

        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-rose-400 font-semibold text-sm">
            <PhoneCall className="w-4 h-4" />
            <span>{t(lang, "emergencyTitle")}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-slate-900/70 rounded-lg p-2">
              <div className="text-slate-400">Emergency</div>
              <div className="text-white font-bold text-sm">112</div>
            </div>
            <div className="bg-slate-900/70 rounded-lg p-2">
              <div className="text-slate-400">Ambulance</div>
              <div className="text-white font-bold text-sm">108</div>
            </div>
            <div className="bg-slate-900/70 rounded-lg p-2">
              <div className="text-slate-400">Tourist Help</div>
              <div className="text-white font-bold text-sm">1363</div>
            </div>
            <div className="bg-slate-900/70 rounded-lg p-2">
              <div className="text-slate-400">Forest Help</div>
              <div className="text-white font-bold text-sm">1926</div>
            </div>
          </div>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} NammaGram Community Tourism Platform • Built with RBAC, Granular Permissions & Eco-Stewardship
      </div>
    </footer>
  );
}
