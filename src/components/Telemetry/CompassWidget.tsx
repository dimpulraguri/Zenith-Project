"use client";

/** Fixed compass rose — top-right corner. Shows N/NE/E/SE/S/SW/W/NW. */
export default function CompassWidget() {
  const dirs = [
    { label: "N", angle: 0 },
    { label: "NE", angle: 45 },
    { label: "E", angle: 90 },
    { label: "SE", angle: 135 },
    { label: "S", angle: 180 },
    { label: "SW", angle: 225 },
    { label: "W", angle: 270 },
    { label: "NW", angle: 315 },
  ];
  const R = 34; // label radius from center

  return (
    <div className="pointer-events-none select-none">
      <div className="relative w-20 h-20 flex items-center justify-center
                      rounded-full border border-soft-white/15 bg-deep-navy/70 backdrop-blur-md">
        {/* Tick marks */}
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 80 80">
          {dirs.map(({ angle }) => {
            const rad = (angle - 90) * (Math.PI / 180);
            const x1 = 40 + 33 * Math.cos(rad), y1 = 40 + 33 * Math.sin(rad);
            const x2 = 40 + 27 * Math.cos(rad), y2 = 40 + 27 * Math.sin(rad);
            const isCardinal = angle % 90 === 0;
            return (
              <line key={angle} x1={x1} y1={y1} x2={x2} y2={y2}
                stroke={isCardinal ? "#78C8FF" : "rgba(232,237,245,0.3)"}
                strokeWidth={isCardinal ? 1.5 : 0.8} />
            );
          })}
          {/* Inner ring */}
          <circle cx="40" cy="40" r="8" fill="none" stroke="rgba(120,200,255,0.15)" strokeWidth="1" />
          {/* North indicator dot */}
          <circle cx="40" cy="9" r="2" fill="#78C8FF" />
        </svg>

        {/* Cardinal labels */}
        {dirs.filter((d) => d.angle % 90 === 0).map(({ label, angle }) => {
          const rad = (angle - 90) * (Math.PI / 180);
          const x = 50 + R * Math.cos(rad);
          const y = 50 + R * Math.sin(rad);
          return (
            <span key={label}
              className="absolute text-[9px] font-mono font-bold"
              style={{
                left: `${x}%`, top: `${y}%`,
                transform: "translate(-50%, -50%)",
                color: label === "N" ? "#78C8FF" : "rgba(232,237,245,0.6)",
              }}>
              {label}
            </span>
          );
        })}

        {/* Center dot */}
        <div className="w-1.5 h-1.5 rounded-full bg-cyan-accent/60 z-10" />
      </div>
      <p className="text-center text-[8px] font-mono text-soft-white/25 mt-0.5 tracking-widest">SKY COMPASS</p>
    </div>
  );
}
