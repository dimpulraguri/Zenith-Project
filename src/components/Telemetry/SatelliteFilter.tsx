"use client";
import { useState } from "react";
import { useAppStore, ALL_CATEGORIES } from "@/stores/appStore";
import { SatelliteCategory } from "@/types/celestial";

const CATEGORY_LABEL: Record<SatelliteCategory, string> = {
  station: "Stations",
  communication: "Comms",
  navigation: "Navigation",
  weather: "Weather",
  science: "Science",
  other: "Other",
};

export default function SatelliteFilter() {
  const [open, setOpen] = useState(false);
  const enabled = useAppStore((s) => s.enabledSatelliteCategories);
  const toggle = useAppStore((s) => s.toggleSatelliteCategory);

  const allOn = enabled.size === ALL_CATEGORIES.length;

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-1.5">
      <button
        onClick={() => setOpen((v) => !v)}
        className={`px-2.5 py-1.5 rounded-sm border text-[9px] font-mono tracking-wider transition-all duration-200 w-full text-center ${
          allOn
            ? "border-soft-white/12 text-soft-white/35 hover:border-soft-white/30 hover:text-soft-white/60"
            : "border-cyan-accent/50 text-cyan-accent bg-cyan-accent/10"
        }`}
        title="Filter satellites by category"
      >
        SAT FILTER{!allOn ? ` (${enabled.size})` : ""}
      </button>

      {open && (
        <div className="flex flex-col gap-1 px-2 py-2 rounded-sm bg-deep-navy/90 backdrop-blur-md border border-soft-white/12 min-w-[120px]">
          {ALL_CATEGORIES.map((cat) => {
            const isOn = enabled.has(cat);
            return (
              <button
                key={cat}
                onClick={() => toggle(cat)}
                className={`flex items-center gap-1.5 px-1.5 py-1 rounded-sm text-[10px] font-mono transition-colors text-left ${
                  isOn ? "text-cyan-accent" : "text-soft-white/30"
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-sm border flex-none ${
                  isOn ? "bg-cyan-accent/70 border-cyan-accent/70" : "border-soft-white/25"
                }`} />
                {CATEGORY_LABEL[cat]}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
