"use client";

import React, { useEffect, useRef, useState } from "react";
import { Compass, Flame, Layers, MapPin, Navigation } from "lucide-react";
import { KARNATAKA_DISTRICTS_META } from "@/lib/karnataka";

export interface MapMarker {
  id: string;
  title: string;
  subtitle?: string;
  category?: string;
  district?: string;
  latitude: number;
  longitude: number;
  popularityScore?: number;
  href?: string;
  googleMapsUrl?: string;
  type?: "DESTINATION" | "BUSINESS";
}

interface InteractiveMapProps {
  markers: MapMarker[];
  height?: string;
  showHeatmapToggle?: boolean;
  defaultHeatmap?: boolean;
  showDistrictsToggle?: boolean;
  defaultShowDistricts?: boolean;
  districtCounts?: Record<string, number>;
  selectedDistrict?: string;
  onSelectDistrict?: (district: string) => void;
  center?: [number, number];
  zoom?: number;
}

export function InteractiveMap({
  markers,
  height = "440px",
  showHeatmapToggle = true,
  defaultHeatmap = false,
  showDistrictsToggle = true,
  defaultShowDistricts = true,
  districtCounts = {},
  selectedDistrict = "",
  onSelectDistrict,
  center,
  zoom = 7,
}: InteractiveMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const [heatmapOn, setHeatmapOn] = useState(defaultHeatmap);
  const [districtsOn, setDistrictsOn] = useState(defaultShowDistricts);
  const [selected, setSelected] = useState<MapMarker | null>(markers[0] ?? null);

  useEffect(() => {
    setSelected(markers[0] ?? null);
  }, [markers]);

  useEffect(() => {
    let mounted = true;
    let leafletMap: import("leaflet").Map | null = null;

    async function initMap() {
      if (!containerRef.current) return;
      const L = (await import("leaflet")).default;
      if (!mounted || !containerRef.current) return;

      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      const defaultCenter: [number, number] =
        center ??
        (selectedDistrict
          ? (() => {
              const d = KARNATAKA_DISTRICTS_META.find((x) => x.name === selectedDistrict);
              return d ? [d.latitude, d.longitude] : [14.85, 75.75];
            })()
          : [14.85, 75.75]); // Karnataka center

      leafletMap = L.map(containerRef.current, {
        center: defaultCenter,
        zoom: selectedDistrict ? 9 : zoom,
        scrollWheelZoom: false,
      });
      mapRef.current = leafletMap;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 18,
      }).addTo(leafletMap);

      // Render all 31 Karnataka District Hubs if toggled on
      if (districtsOn) {
        KARNATAKA_DISTRICTS_META.forEach((dist) => {
          const isSelected = selectedDistrict === dist.name;
          const count = districtCounts[dist.name] ?? 0;
          const distMarker = L.circleMarker([dist.latitude, dist.longitude], {
            radius: isSelected ? 10 : 6,
            color: isSelected ? "#f59e0b" : "#0284c7",
            weight: isSelected ? 3 : 2,
            fillColor: isSelected ? "#fbbf24" : "#e0f2fe",
            fillOpacity: 0.9,
          }).addTo(leafletMap!);

          distMarker.bindTooltip(`${dist.name} (${count})`, {
            direction: "top",
            offset: [0, -6],
          });

          distMarker.on("click", () => {
            if (onSelectDistrict) {
              onSelectDistrict(dist.name);
            }
          });
        });
      }

      // Render tourist destination markers
      markers.forEach((m) => {
        if (heatmapOn) {
          const score = Math.max(25, m.popularityScore ?? 60);
          L.circle([m.latitude, m.longitude], {
            radius: score * 200,
            color: score > 85 ? "#e11d48" : score > 70 ? "#f59e0b" : "#0284c7",
            fillColor: score > 85 ? "#fb7185" : score > 70 ? "#fbbf24" : "#38bdf8",
            fillOpacity: 0.28,
            weight: 1,
          }).addTo(leafletMap!);
        }

        const pinColor = m.type === "BUSINESS" ? "#0284c7" : "#1b4332";
        const marker = L.circleMarker([m.latitude, m.longitude], {
          radius: 8,
          color: "#ffffff",
          weight: 2,
          fillColor: pinColor,
          fillOpacity: 0.95,
        }).addTo(leafletMap!);

        const osmUrl = `https://www.openstreetmap.org/directions?to=${m.latitude}%2C${m.longitude}`;
        const gmapsUrl =
          m.googleMapsUrl ||
          `https://www.google.com/maps/search/?api=1&query=${m.latitude},${m.longitude}`;

        marker.bindPopup(
          `<div style="min-width:190px;font-family:sans-serif">
            <strong style="color:#1b4332;font-size:13px">${m.title}</strong>
            ${m.subtitle ? `<div style="font-size:11px;color:#475569;margin-top:2px">${m.subtitle}</div>` : ""}
            <div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:8px;font-size:11px">
              ${m.href ? `<a href="${m.href}" style="color:#1b4332;font-weight:700;text-decoration:underline">Details</a>` : ""}
              <a href="${gmapsUrl}" target="_blank" rel="noopener noreferrer" style="color:#0284c7;font-weight:700;text-decoration:underline">Google Maps</a>
              <a href="${osmUrl}" target="_blank" rel="noopener noreferrer" style="color:#475569;font-weight:600;text-decoration:underline">OSM Route</a>
            </div>
          </div>`
        );

        marker.on("click", () => {
          setSelected(m);
        });
      });

      if (markers.length > 0 && !center && selectedDistrict) {
        const bounds = L.latLngBounds(markers.map((m) => [m.latitude, m.longitude]));
        leafletMap.fitBounds(bounds, { padding: [36, 36], maxZoom: 11 });
      } else if (!center && !selectedDistrict && markers.length > 0 && markers.length <= 8) {
        const bounds = L.latLngBounds(markers.map((m) => [m.latitude, m.longitude]));
        leafletMap.fitBounds(bounds, { padding: [36, 36], maxZoom: 10 });
      }
    }

    initMap();
    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [markers, heatmapOn, districtsOn, selectedDistrict, districtCounts, center, zoom, onSelectDistrict]);

  return (
    <div className="rounded-2xl overflow-hidden border border-emerald-900/15 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#f5efe6] dark:bg-slate-800/80 border-b border-emerald-900/10 dark:border-slate-700">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#1b4332] dark:text-emerald-300">
          <Layers className="w-4 h-4 text-[#0284c7]" />
          <span>
            Karnataka Interactive Map ({markers.length} places
            {selectedDistrict ? ` in ${selectedDistrict}` : " across 31 districts"})
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {showDistrictsToggle && (
            <button
              type="button"
              onClick={() => setDistrictsOn((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                districtsOn
                  ? "bg-[#0284c7] text-white"
                  : "bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600"
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{districtsOn ? "31 Districts On" : "Show 31 Districts"}</span>
            </button>
          )}

          {showHeatmapToggle && (
            <button
              type="button"
              onClick={() => setHeatmapOn((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                heatmapOn
                  ? "bg-rose-600 text-white"
                  : "bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600"
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{heatmapOn ? "Heatmap Active" : "Show Heatmap"}</span>
            </button>
          )}
        </div>
      </div>

      <div ref={containerRef} style={{ height }} className="w-full bg-emerald-50 dark:bg-slate-800" />

      {selected && (
        <div className="px-4 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#1b4332] dark:text-emerald-400 shrink-0" />
            <div>
              <span className="font-semibold">{selected.title}</span>
              {selected.subtitle && (
                <span className="text-slate-500 dark:text-slate-400 ml-2">• {selected.subtitle}</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={
                selected.googleMapsUrl ||
                `https://www.google.com/maps/search/?api=1&query=${selected.latitude},${selected.longitude}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1b4332] hover:bg-[#2d6a4f] text-white text-xs font-semibold transition-colors"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Google Maps</span>
            </a>
            <a
              href={`https://www.openstreetmap.org/directions?to=${selected.latitude}%2C${selected.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0284c7] hover:bg-sky-700 text-white text-xs font-semibold transition-colors"
            >
              <span>OSM Directions</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
