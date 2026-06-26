"use client";

import { ObserverLocation } from "@/types/observer";
import { formatLocalDate, formatLocalTime, describeSkyState } from "@/utils/time";

interface ObserverPanelProps {
  location: ObserverLocation;
  currentTime: Date;
  sunAltitude: number;
}

const SKY_STATE_LABEL: Record<ReturnType<typeof describeSkyState>, string> = {
  day: "DAY",
  sunset: "SUNSET",
  twilight: "TWILIGHT",
  night: "NIGHT",
};

export default function ObserverPanel({
  location,
  currentTime,
  sunAltitude,
}: ObserverPanelProps) {
  const skyState = describeSkyState(sunAltitude);

  return (
    <div className="pointer-events-auto inline-block px-3 py-2.5 md:px-4 md:py-3 rounded-sm bg-deep-navy/65 backdrop-blur-sm border border-soft-white/10 max-w-[200px] md:max-w-xs">
      <p className="text-[9px] md:text-[10px] tracking-[0.2em] text-cyan-accent/70 font-mono mb-1.5">
        OBSERVER
      </p>
      {/* Location label — truncated gracefully on mobile */}
      <p className="text-xs md:text-sm text-soft-white font-medium truncate">
        {location.label}
      </p>
      <p className="text-[10px] md:text-xs text-soft-white/50 font-mono mt-0.5">
        {location.latitude.toFixed(2)}°, {location.longitude.toFixed(2)}°
      </p>

      <div className="mt-2 pt-2 border-t border-soft-white/10 space-y-0.5">
        <p className="text-[11px] md:text-xs font-mono text-soft-white/80">
          {formatLocalTime(currentTime, location.timezone)}
        </p>
        {/* Date hidden on very small screens to save space */}
        <p className="hidden sm:block text-[10px] font-mono text-soft-white/40">
          {formatLocalDate(currentTime, location.timezone)}
        </p>
        <p className="text-[9px] md:text-[10px] font-mono text-cyan-accent/60 uppercase tracking-wide mt-0.5">
          {SKY_STATE_LABEL[skyState]}
        </p>
      </div>
    </div>
  );
}
