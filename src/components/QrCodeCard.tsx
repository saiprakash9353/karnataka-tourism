"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Printer, QrCode } from "lucide-react";

export function QrCodeCard({
  destinationId,
  title,
  locationName,
}: {
  destinationId: string;
  title: string;
  locationName: string;
}) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    const url = `${window.location.origin}/destination/${destinationId}`;
    QRCode.toDataURL(url, {
      width: 200,
      margin: 2,
      color: { dark: "#1b4332", light: "#ffffff" },
    })
      .then(setDataUrl)
      .catch(() => {});
  }, [destinationId]);

  return (
    <div className="card-elevated rounded-2xl p-5 flex flex-col items-center text-center gap-3">
      <div className="flex items-center gap-2 text-sm font-bold text-[#1b4332] dark:text-emerald-300">
        <QrCode className="w-4 h-4 text-[#0284c7]" />
        <span>QR Destination Information</span>
      </div>
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={`QR code for ${title}`}
          className="w-36 h-36 rounded-xl border border-emerald-900/15 bg-white p-1"
        />
      ) : (
        <div className="w-36 h-36 rounded-xl bg-slate-100 animate-pulse" />
      )}
      <div className="text-xs text-slate-600 dark:text-slate-400">
        Scan on-site at <strong>{locationName}</strong> for live trail details, audio/accessibility info & emergency contacts.
      </div>
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
      >
        <Printer className="w-3.5 h-3.5" />
        <span>Print Trail Placard</span>
      </button>
    </div>
  );
}
