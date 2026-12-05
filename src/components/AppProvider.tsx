"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { SupportedLang } from "@/lib/i18n";

export interface ClientUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  profilePictureUrl: string | null;
  bio: string | null;
  roleId: string;
  roleName: string;
  roleLabel: string;
  status: string;
  emailVerified: boolean;
  preferredLanguage: string;
  mediaConsent: "ASK" | "ALLOWED" | "DENIED";
  uploadLimitMb: number;
  maxUploads: number;
  contributionScore: number;
  permissions: string[];
  deniedByPlatform: string[];
}

export interface PlatformPublicSettings {
  platformName: string;
  ownerInitialized: boolean;
  allowRegistration: boolean;
  allowImageUploads: boolean;
  allowVideoUploads: boolean;
  allowReviewPublishing: boolean;
  allowDestinationSubmissions: boolean;
  allowBusinessRegistrations: boolean;
  allowEventPublishing: boolean;
  maxImageSizeMb: number;
  maxVideoSizeMb: number;
  announcementBanner: string | null;
  emergencyContactsJson: string;
}

interface AppContextValue {
  user: ClientUser | null;
  unreadNotifications: number;
  settings: PlatformPublicSettings | null;
  loadingAuth: boolean;
  theme: "light" | "dark";
  lang: SupportedLang;
  toggleTheme: () => void;
  setLang: (l: SupportedLang) => void;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
  hasPerm: (perm: string) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [settings, setSettings] = useState<PlatformPublicSettings | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [lang, setLangState] = useState<SupportedLang>("en");

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
        setUnreadNotifications(data.unreadNotifications ?? 0);
        setSettings(data.settings ?? null);
        if (data.user?.preferredLanguage && ["en", "kn", "hi"].includes(data.user.preferredLanguage)) {
          setLangState(data.user.preferredLanguage as SupportedLang);
        }
      }
    } catch {
      // ignore transient network errors
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    const savedTheme = localStorage.getItem("ct_theme");
    if (savedTheme === "dark") {
      setTheme("dark");
      document.documentElement.classList.add("dark");
    }
    const savedLang = localStorage.getItem("ct_lang");
    if (savedLang && ["en", "kn", "hi"].includes(savedLang)) {
      setLangState(savedLang as SupportedLang);
    }
    refreshAuth();
  }, [refreshAuth]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      localStorage.setItem("ct_theme", next);
      if (next === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      return next;
    });
  }, []);

  const setLang = useCallback(
    (next: SupportedLang) => {
      setLangState(next);
      localStorage.setItem("ct_lang", next);
      if (user) {
        fetch("/api/user/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ preferredLanguage: next }),
        }).catch(() => {});
      }
    },
    [user]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setUnreadNotifications(0);
  }, []);

  const hasPerm = useCallback(
    (perm: string) => {
      if (!user) return false;
      if (user.roleName === "SUPER_ADMIN") return true;
      return user.permissions.includes(perm);
    },
    [user]
  );

  return (
    <AppContext.Provider
      value={{
        user,
        unreadNotifications,
        settings,
        loadingAuth,
        theme,
        lang,
        toggleTheme,
        setLang,
        refreshAuth,
        logout,
        hasPerm,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
