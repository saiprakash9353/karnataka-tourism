"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Plus } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { MediaUploader } from "@/components/MediaUploadPermissionModal";

interface ManagedBiz {
  id: string;
  name: string;
  openingHours: string;
  offersText: string | null;
  servicesOffered: string;
  marketplaceItems: string;
  galleryUrls: string;
}

export default function BusinessManagePage() {
  const { user, loadingAuth, hasPerm } = useApp();
  const [businesses, setBusinesses] = useState<ManagedBiz[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [openingHours, setOpeningHours] = useState("");
  const [offersText, setOffersText] = useState("");
  const [servicesText, setServicesText] = useState("");
  const [itemName, setItemName] = useState("");
  const [itemPrice, setItemPrice] = useState("");
  const [itemDesc, setItemDesc] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/businesses?mine=true");
    if (res.ok) {
      const data = await res.json();
      const list: ManagedBiz[] = data.businesses || [];
      setBusinesses(list);
      if (list[0] && !selectedId) {
        selectBiz(list[0]);
      }
    }
  };

  const selectBiz = (b: ManagedBiz) => {
    setSelectedId(b.id);
    setOpeningHours(b.openingHours);
    setOffersText(b.offersText || "");
    try {
      setServicesText(JSON.parse(b.servicesOffered || "[]").join(", "));
    } catch {
      setServicesText("");
    }
  };

  useEffect(() => {
    if (user && hasPerm("manage_businesses")) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const currentBiz = businesses.find((b) => b.id === selectedId);

  const saveUpdates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentBiz) return;
    setMsg(null);
    let existingItems: { name: string; price: string; description: string }[] = [];
    try {
      existingItems = JSON.parse(currentBiz.marketplaceItems || "[]");
    } catch {
      // ignore
    }
    if (itemName.trim() && itemPrice.trim()) {
      existingItems.push({
        name: itemName.trim(),
        price: itemPrice.trim(),
        description: itemDesc.trim() || "Locally crafted",
      });
    }

    const res = await fetch(`/api/businesses/${currentBiz.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        openingHours,
        offersText,
        servicesOffered: servicesText.split(",").map((s) => s.trim()).filter(Boolean),
        marketplaceItems: existingItems,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(data.message);
      setItemName("");
      setItemPrice("");
      setItemDesc("");
      load();
    }
  };

  const addGalleryPhoto = async (url: string) => {
    if (!currentBiz) return;
    let gallery: string[] = [];
    try {
      gallery = JSON.parse(currentBiz.galleryUrls || "[]");
    } catch {
      // ignore
    }
    gallery.push(url);
    await fetch(`/api/businesses/${currentBiz.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ galleryUrls: gallery }),
    });
    setMsg("Gallery photo added!");
    load();
  };

  if (loadingAuth) return <div className="max-w-5xl mx-auto p-8">Loading...</div>;
  if (!user || !hasPerm("manage_businesses")) {
    return (
      <div className="max-w-md mx-auto p-12 text-center">
        Business Owner permission required. <Link href="/login" className="underline text-[#0284c7]">Sign In</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
          Manage Services, Marketplace & Offers
        </h1>
        <Link href="/business/dashboard" className="text-xs font-semibold text-[#0284c7] hover:underline">
          ← Back to Dashboard
        </Link>
      </div>

      {businesses.length === 0 ? (
        <div className="card-elevated rounded-2xl p-8 text-center">
          Register a business first on the{" "}
          <Link href="/business/profile" className="text-[#0284c7] underline font-semibold">
            Business Profile page
          </Link>
          .
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {businesses.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => selectBiz(b)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  selectedId === b.id ? "bg-[#1b4332] text-white" : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>

          {currentBiz && (
            <form onSubmit={saveUpdates} className="card-elevated rounded-2xl p-6 space-y-4">
              <div>
                <label className="text-xs font-semibold block mb-1">Opening Hours</label>
                <input
                  type="text"
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">Special Offers & Announcements</label>
                <input
                  type="text"
                  value={offersText}
                  onChange={(e) => setOffersText(e.target.value)}
                  placeholder="e.g. 15% off eco-stays this monsoon!"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold block mb-1">Tourism Services (comma separated)</label>
                <input
                  type="text"
                  value={servicesText}
                  onChange={(e) => setServicesText(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
                />
              </div>

              <div className="bg-[#f5efe6] dark:bg-slate-800/70 rounded-xl p-4 space-y-2">
                <div className="text-xs font-bold flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5 text-[#0284c7]" />
                  <span>Add Local Marketplace Product (optional)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="Product name"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={itemPrice}
                    onChange={(e) => setItemPrice(e.target.value)}
                    placeholder="Price (e.g. ₹350)"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={itemDesc}
                    onChange={(e) => setItemDesc(e.target.value)}
                    placeholder="Short description"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <div className="text-xs font-bold">Add Photo to Business Gallery</div>
                <MediaUploader
                  context="BUSINESS"
                  entityId={currentBiz.id}
                  label="Upload Business Gallery Photo"
                  onUploaded={(url) => addGalleryPhoto(url)}
                />
              </div>

              {msg && (
                <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 p-3 rounded-xl">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{msg}</span>
                </div>
              )}

              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] text-white font-semibold text-sm cursor-pointer"
              >
                Save Changes
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
