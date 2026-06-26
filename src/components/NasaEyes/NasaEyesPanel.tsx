"use client";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

const NASA_EYES_URL = "https://eyes.nasa.gov/apps/solar-system/#/home?embed=true";
const LOAD_TIMEOUT_MS = 4000;

export default function NasaEyesPanel() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [showFallbackHint, setShowFallbackHint] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!open) {
      setLoaded(false);
      setShowFallbackHint(false);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      return;
    }
    // If the iframe's onLoad hasn't fired within a few seconds, NASA's
    // embedding policy may be blocking the frame outright (browsers don't
    // raise a catchable error for X-Frame-Options/CSP frame-ancestors
    // blocks — the frame just silently stays blank).
    timeoutRef.current = setTimeout(() => {
      if (!loaded) setShowFallbackHint(true);
    }, LOAD_TIMEOUT_MS);
    return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); };
  }, [open, loaded]);

  return (
    <>
      {/* Toggle button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="pointer-events-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border
                   border-soft-white/15 bg-deep-navy/70 backdrop-blur-sm text-[9px] font-mono
                   text-soft-white/50 hover:border-cyan-accent/40 hover:text-cyan-accent
                   transition-colors duration-200 tracking-wide whitespace-nowrap"
        title="NASA Eyes on the Solar System"
      >
        <span>🌌</span>
        <span>NASA EYES</span>
      </button>

      {/* Full-screen overlay */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[2000] flex flex-col bg-space-black"
          >
            {/* Header */}
            <div className="flex-none flex items-center justify-between px-5 py-3 bg-deep-navy/90 backdrop-blur-md border-b border-soft-white/10">
              <div>
                <p className="text-xs font-mono text-cyan-accent/70 tracking-widest">NASA — EYES ON THE SOLAR SYSTEM</p>
                <p className="text-[10px] font-mono text-soft-white/30 mt-0.5">Interactive 3D solar system visualization</p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={NASA_EYES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-sm border border-cyan-accent/30 text-xs font-mono
                             text-cyan-accent/70 hover:border-cyan-accent/60 hover:text-cyan-accent transition-colors"
                >
                  Open in new tab ↗
                </a>
                <button
                  onClick={() => setOpen(false)}
                  className="px-4 py-1.5 rounded-sm border border-soft-white/15 text-xs font-mono
                             text-soft-white/50 hover:border-cyan-accent/40 hover:text-soft-white transition-colors"
                >
                  ✕ CLOSE
                </button>
              </div>
            </div>

            {/* iframe */}
            <div className="flex-1 relative">
              {!loaded && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <p className="text-soft-white/30 text-xs font-mono animate-pulse">Loading visualization...</p>
                </div>
              )}

              {showFallbackHint && !loaded && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
                  <p className="text-soft-white/50 text-sm font-mono">
                    NASA's embed isn't rendering here — they may have changed how Eyes can be framed.
                  </p>
                  <a
                    href={NASA_EYES_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-sm border border-cyan-accent/40 text-sm font-mono
                               text-cyan-accent hover:border-cyan-accent hover:bg-cyan-accent/10 transition-colors"
                  >
                    Open NASA Eyes in a new tab ↗
                  </a>
                </div>
              )}

              <iframe
                src={NASA_EYES_URL}
                className="w-full h-full border-0"
                allow="accelerometer; gyroscope; autoplay; encrypted-media; fullscreen; xr-spatial-tracking; clipboard-write"
                allowFullScreen
                referrerPolicy="no-referrer-when-downgrade"
                title="NASA Eyes on the Solar System"
                onLoad={() => setLoaded(true)}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
