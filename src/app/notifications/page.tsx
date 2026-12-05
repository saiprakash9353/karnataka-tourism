"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { useApp } from "@/components/AppProvider";

interface Notif {
  id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export default function NotificationsPage() {
  const { user, refreshAuth, loadingAuth } = useApp();
  const [notifications, setNotifications] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/notifications");
    if (res.ok) {
      const data = await res.json();
      setNotifications(data.notifications || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user) load();
    else setLoading(false);
  }, [user]);

  const markRead = async (id?: string) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(id ? { id } : {}),
    });
    await load();
    await refreshAuth();
  };

  if (loadingAuth || loading) return <div className="max-w-4xl mx-auto p-8">Loading notifications...</div>;
  if (!user) {
    return (
      <div className="max-w-md mx-auto p-12 text-center space-y-3">
        <p>Sign in to view your notifications.</p>
        <Link href="/login" className="text-[#0284c7] underline font-semibold">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Bell className="w-6 h-6 text-[#0284c7]" />
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1b4332] dark:text-emerald-300">
            Notification Centre
          </h1>
        </div>
        <button
          type="button"
          onClick={() => markRead()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <CheckCheck className="w-4 h-4 text-[#2d6a4f]" />
          <span>Mark All Read</span>
        </button>
      </div>

      {notifications.length === 0 ? (
        <div className="card-elevated rounded-2xl p-10 text-center text-slate-500">
          You are all caught up! No notifications yet.
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`card-elevated rounded-2xl p-4 flex flex-wrap items-start justify-between gap-3 ${
                !n.isRead ? "border-l-4 border-l-[#0284c7]" : "opacity-80"
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[#0284c7]">
                    {n.type}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="font-bold text-sm">{n.title}</div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">{n.message}</p>
                {n.link && (
                  <Link href={n.link} className="text-xs font-semibold text-[#0284c7] hover:underline inline-block pt-1">
                    Open Details →
                  </Link>
                )}
              </div>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => markRead(n.id)}
                  className="text-xs font-semibold text-[#1b4332] dark:text-emerald-300 hover:underline cursor-pointer"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
