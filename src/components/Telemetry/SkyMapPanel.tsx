"use client";

import { useMemo, useState } from "react";
import { CelestialObject } from "@/types/celestial";
import { useAppStore } from "@/stores/appStore";

interface SkyMapPanelProps {
  celestialObjects: CelestialObject[];
  /** Optional id of the satellite/object currently being pass-predicted, drawn as a faint arc. */
  passArc?: { azimuth: number; altitude: number }[] | null;
}

const SIZE = 220;
const CENTER = SIZE / 2;
const RADIUS = SIZE / 2 - 14;

const TYPE_COLOR: Record<string, string> = {
  sun: "#fff4d6",
  moon: "#e8edf5",
  planet: "#9bb8ff",
  iss: "#78c8ff",
  satellite: "#ffd9a0",
  star: "#e8edf5",
  comet: "#ffb38a",
  asteroid: "#ffb38a",
  constellation: "#78c8ff",
  nebula: "#9bb8ff",
  galaxy: "#9bb8ff",
};

/** Projects altitude/azimuth onto the 2D horizon disc. Zenith (alt=90) is the
 * center; the horizon (alt=0) is the outer ring. Azimuth 0 (north) points up. */
function project(altitude: number, azimuth: number) {
  const r = RADIUS * (1 - Math.max(0, altitude) / 90);
  const theta = (azimuth - 90) * (Math.PI / 180); // rotate so 0deg(N) is "up"
  const x = CENTER + r * Math.cos(theta);
  const y = CENTER + r * Math.sin(theta);
  return { x, y };
}

export default function SkyMapPanel({ celestialObjects, passArc }: SkyMapPanelProps) {
  const selectedId = useAppStore((s) => s.selectedObjectId);
  const selectObject = useAppStore((s) => s.selectObject);
  const [hoverId, setHoverId] = useState<string | null>(null);

  // Only plot objects that are above (or just below, for context) the horizon,
  // and skip individual background stars/constellations to keep the disc legible.
  const plottable = useMemo(
    () =>
      celestialObjects.filter(
        (o) =>
          o.coordinates.altitude > -5 &&
          ["sun", "moon", "planet", "iss", "satellite", "comet", "asteroid"].includes(o.type)
      ),
    [celestialObjects]
  );

  const hovered = plottable.find((o) => o.id === hoverId) ?? null;

  return (
    <div className="pointer-events-auto px-3 py-2.5 rounded-sm bg-deep-navy/75 backdrop-blur-sm border border-soft-white/10 w-[220px]">
      <div className="flex items-center justify-between mb-1.5">
        <p className="text-[10px] tracking-[0.2em] text-cyan-accent/70 font-mono">SKY MAP</p>
        <p className="text-[9px] font-mono text-soft-white/30">
          {hovered ? hovered.name : "horizon view"}
        </p>
      </div>

      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="block mx-auto">
        {/* Altitude rings: horizon, 30deg, 60deg, zenith */}
        {[0, 30, 60].map((alt) => (
          <circle
            key={alt}
            cx={CENTER}
            cy={CENTER}
            r={RADIUS * (1 - alt / 90)}
            fill="none"
            stroke="rgba(232,237,245,0.08)"
            strokeWidth="1"
          />
        ))}
        {/* Horizon disc fill */}
        <circle cx={CENTER} cy={CENTER} r={RADIUS} fill="rgba(120,200,255,0.03)" />

        {/* Cardinal cross-hairs */}
        <line x1={CENTER} y1={CENTER - RADIUS} x2={CENTER} y2={CENTER + RADIUS} stroke="rgba(232,237,245,0.06)" />
        <line x1={CENTER - RADIUS} y1={CENTER} x2={CENTER + RADIUS} y2={CENTER} stroke="rgba(232,237,245,0.06)" />

        {/* Cardinal labels */}
        <text x={CENTER} y={CENTER - RADIUS - 4} textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#78c8ff" opacity="0.6">N</text>
        <text x={CENTER} y={CENTER + RADIUS + 11} textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#e8edf5" opacity="0.35">S</text>
        <text x={CENTER + RADIUS + 7} y={CENTER + 3} textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#e8edf5" opacity="0.35">E</text>
        <text x={CENTER - RADIUS - 7} y={CENTER + 3} textAnchor="middle" fontSize="9" fontFamily="monospace" fill="#e8edf5" opacity="0.35">W</text>

        {/* Optional pass arc for the selected/predicted satellite */}
        {passArc && passArc.length > 1 && (
          <polyline
            points={passArc
              .filter((p) => p.altitude >= 0)
              .map((p) => {
                const { x, y } = project(p.altitude, p.azimuth);
                return `${x},${y}`;
              })
              .join(" ")}
            fill="none"
            stroke="#78c8ff"
            strokeWidth="1.5"
            strokeDasharray="3 3"
            opacity="0.6"
          />
        )}

        {/* Objects */}
        {plottable.map((o) => {
          const { x, y } = project(o.coordinates.altitude, o.coordinates.azimuth);
          const isSelected = o.id === selectedId;
          const isBelow = o.coordinates.altitude < 0;
          const baseColor = TYPE_COLOR[o.type] ?? "#e8edf5";
          const size = o.type === "sun" ? 6 : o.type === "moon" ? 5 : o.type === "iss" ? 4 : 3;

          return (
            <g
              key={o.id}
              onClick={() => selectObject(o)}
              onMouseEnter={() => setHoverId(o.id)}
              onMouseLeave={() => setHoverId((id) => (id === o.id ? null : id))}
              className="cursor-pointer"
              opacity={isBelow ? 0.25 : 1}
            >
              <circle
                cx={x}
                cy={y}
                r={isSelected ? size + 3 : size}
                fill={isSelected ? "transparent" : baseColor}
                stroke={isSelected ? baseColor : "none"}
                strokeWidth={isSelected ? 1.5 : 0}
              />
              {isSelected && <circle cx={x} cy={y} r={size} fill={baseColor} />}
            </g>
          );
        })}

        {/* Zenith marker */}
        <circle cx={CENTER} cy={CENTER} r="1.5" fill="rgba(232,237,245,0.4)" />
      </svg>

      <p className="text-[9px] font-mono text-soft-white/25 text-center mt-1">
        center = zenith &middot; edge = horizon
      </p>
    </div>
  );
}
