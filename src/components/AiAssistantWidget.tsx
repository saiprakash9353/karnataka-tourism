"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bot, Send, Sparkles, X } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { t } from "@/lib/i18n";

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  recommendations?: { id: string; title: string; locationName: string }[];
}

export function AiAssistantWidget() {
  const { lang } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Namaste! I am NammaGram Karnataka Tourism AI covering all 31 districts of Karnataka. Ask about any district (e.g., Yadgir, Hampi, Kodagu, Udupi, Bidar), one-day or weekend trips, wildlife sanctuaries, waterfalls, hidden gems, or local food!",
    },
  ]);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, language: lang }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply || data.error || "Unable to fetch recommendations right now.",
          recommendations: data.recommendations,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "Connection error. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-[#1b4332] to-[#0284c7] text-white font-semibold text-sm shadow-xl hover:scale-105 transition-transform cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>AI Travel Concierge</span>
        </button>
      ) : (
        <div className="w-[340px] sm:w-[390px] max-h-[520px] flex flex-col rounded-2xl overflow-hidden shadow-2xl border border-emerald-900/20 dark:border-slate-700 bg-white dark:bg-slate-900 animate-fade-in">
          <div className="px-4 py-3 bg-gradient-to-r from-[#1b4332] to-[#0284c7] text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5" />
              <div>
                <div className="font-bold text-sm">{t(lang, "aiAssistantTitle")}</div>
                <div className="text-[11px] text-sky-100">Grounded in verified community data</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-[#f5efe6]/60 dark:bg-slate-950/60 max-h-[340px]">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm whitespace-pre-line ${
                    m.role === "user"
                      ? "bg-[#1b4332] text-white rounded-br-none"
                      : "bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-none"
                  }`}
                >
                  {m.text}
                </div>
                {m.recommendations && m.recommendations.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.recommendations.map((rec) => (
                      <Link
                        key={rec.id}
                        href={`/destination/${rec.id}`}
                        className="text-[11px] px-2.5 py-1 rounded-full bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200 font-medium hover:underline"
                      >
                        {rec.title}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="text-xs text-slate-500 italic px-2">Thinking with local insights...</div>
            )}
          </div>

          <div className="px-3 py-2 border-t border-slate-200 dark:border-slate-800 flex gap-1.5 overflow-x-auto bg-white dark:bg-slate-900">
            {["Yadgir hidden gems", "Hampi weekend trip", "Udupi beaches", "Wildlife sanctuaries"].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendPrompt(chip)}
                className="shrink-0 text-[11px] px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-slate-800 text-[#1b4332] dark:text-emerald-300 border border-emerald-200 dark:border-slate-700 hover:bg-emerald-100 cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="p-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 bg-white dark:bg-slate-900"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t(lang, "aiAssistantPlaceholder")}
              className="flex-1 text-xs sm:text-sm px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 outline-none focus:ring-2 focus:ring-[#2d6a4f]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 rounded-xl bg-[#1b4332] hover:bg-[#2d6a4f] disabled:opacity-50 text-white cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
