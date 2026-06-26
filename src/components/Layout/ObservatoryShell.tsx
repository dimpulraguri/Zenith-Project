"use client";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState, useRef, useCallback } from "react";
import { useObserverStore } from "@/stores/observerStore";
import { useObserverClock } from "@/hooks/useObserver";
import { usePlanetPositions } from "@/hooks/usePlanetPositions";
import { useIss } from "@/hooks/useISS";
import { useSatellites } from "@/hooks/useSatellites";
import { useOrbitTrail } from "@/hooks/useOrbitTrail";
import { useWeather } from "@/hooks/useWeather";
import { usePassPrediction } from "@/hooks/usePassPrediction";
import { useAppStore } from "@/stores/appStore";
import { ObserverLocation } from "@/types/observer";
import { CelestialObject } from "@/types/celestial";
import { WeatherData } from "@/services/weather/weatherService";
import { SatellitePass } from "@/services/celestrak/passPredictionService";
import ObservabilityPanel from "@/components/Telemetry/ObservabilityPanel";
import SkyMapPanel from "@/components/Telemetry/SkyMapPanel";
import ShareButton from "@/components/Telemetry/ShareButton";
import { parseShareParams } from "@/utils/shareLink";
import ObjectPanel from "@/components/Telemetry/ObjectPanel";
import TimeControls from "@/components/Telemetry/TimeControls";
import CompassWidget from "@/components/Telemetry/CompassWidget";
import LandingPage from "@/components/Landing/LandingPage";
import NasaEyesPanel from "@/components/NasaEyes/NasaEyesPanel";
import SatelliteFilter from "@/components/Telemetry/SatelliteFilter";
import PassPredictorPanel from "@/components/Telemetry/PassPredictorPanel";
import ObserverPanel from "@/components/Telemetry/ObserverPanel";
import IssPanel from "@/components/Telemetry/IssPanel";
import SpaceWeatherPanel from "@/components/Telemetry/SpaceWeatherPanel";
import SourceInspectorPanel, { SourceEntry } from "@/components/Telemetry/SourceInspectorPanel";
import { useSpaceWeather } from "@/hooks/useSpaceWeather";

const LocationSelector = dynamic(() => import("@/components/LocationSelector/LocationSelector"), { ssr: false });
const SkyScene = dynamic(() => import("@/components/Sky/SkyScene"), { ssr: false });

// ── Transition screen ─────────────────────────────────────────────────────────
const MSGS = [
  "Initializing observatory...", "Synchronizing telemetry...",
  "Computing celestial positions...", "Building sky model...", "Loading orbital data...",
];

function TransitionScreen({ location }: { location: ObserverLocation }) {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const i = setInterval(() => setIdx((n) => Math.min(n + 1, MSGS.length - 1)), 620);
    return () => clearInterval(i);
  }, []);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="absolute inset-0 flex flex-col items-center justify-center bg-space-black px-6">
      <motion.div
        initial={{ scale: 2.2, opacity: 0.35 }} animate={{ scale: 0.12, opacity: 0 }}
        transition={{ duration: 3.2, ease: "easeInOut" }}
        className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full"
        style={{ background: "radial-gradient(circle, rgba(120,200,255,0.18) 0%, transparent 70%)" }}
      />
      <p className="text-[10px] sm:text-[11px] font-mono tracking-[0.3em] text-cyan-accent/60 mb-2 text-center">{location.label.toUpperCase()}</p>
      <p className="text-[10px] font-mono text-soft-white/30 mb-5 text-center">
        {Math.abs(location.latitude).toFixed(3)}°{location.latitude >= 0 ? "N" : "S"} &nbsp;
        {Math.abs(location.longitude).toFixed(3)}°{location.longitude >= 0 ? "E" : "W"}
      </p>
      <p className="text-sm font-mono text-soft-white/40">{MSGS[idx]}</p>
    </motion.div>
  );
}

// ── Right-side control buttons ────────────────────────────────────────────────
function SideControls({
  showOrbits, onOrbitToggle, onZoomIn, onZoomOut, tleCount
}: {
  showOrbits: boolean; onOrbitToggle: () => void;
  onZoomIn: () => void; onZoomOut: () => void; tleCount: number;
}) {
  const btnCls = "pointer-events-auto px-2.5 py-1.5 rounded-sm border text-[9px] font-mono tracking-wider transition-all duration-200 w-full text-center";
  const activeCls = "border-cyan-accent/50 text-cyan-accent bg-cyan-accent/10";
  const inactiveCls = "border-soft-white/12 text-soft-white/35 hover:border-soft-white/30 hover:text-soft-white/60";

  return (
    <div className="flex flex-col gap-2 items-end">
      <button onClick={onZoomIn} className={`${btnCls} ${inactiveCls}`} title="Zoom in">ZOOM +</button>
      <button onClick={onZoomOut} className={`${btnCls} ${inactiveCls}`} title="Zoom out">ZOOM −</button>
      <button onClick={onOrbitToggle} className={`${btnCls} ${showOrbits ? activeCls : inactiveCls}`}>
        {showOrbits ? "ORBITS ON" : "ORBITS OFF"}
      </button>
      {tleCount > 0 && (
        <div className="px-2.5 py-1 rounded-sm border border-soft-white/8 bg-deep-navy/60 backdrop-blur-sm">
          <p className="text-[8px] font-mono text-soft-white/25 text-center">{tleCount} sats</p>
        </div>
      )}
    </div>
  );
}

// ── Mobile bottom-tray tabs ────────────────────────────────────────────────────
type MobileTab = "object" | "time" | "sky" | "controls";

interface MobileTrayProps {
  activeTab: MobileTab;
  setActiveTab: (t: MobileTab) => void;
  hasSelection: boolean;
  location: ObserverLocation;
  weather: WeatherData | null;
  weatherError: string | null;
  allObjects: CelestialObject[];
  issError: string | null;
  passes: SatellitePass[];
  passLoading: boolean;
  passError: string | null;
  showOrbits: boolean;
  onOrbitToggle: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  tleCount: number;
  spaceWeather: ReturnType<typeof useSpaceWeather>;
  sourceEntries: SourceEntry[];
}

function MobileTray({
  activeTab, setActiveTab, hasSelection,
  location, weather, weatherError, allObjects,
  issError, passes, passLoading, passError,
  showOrbits, onOrbitToggle, onZoomIn, onZoomOut, tleCount,
  spaceWeather, sourceEntries,
}: MobileTrayProps) {
  const TABS: { id: MobileTab; label: string; show: boolean }[] = [
    { id: "object", label: "OBJECT", show: hasSelection },
    { id: "time", label: "TIME", show: true },
    { id: "sky", label: "SKY", show: true },
    { id: "controls", label: "VIEW", show: true },
  ];

  return (
    <div className="pointer-events-auto flex flex-col">
      {/* Panel content */}
      <div className="px-3 pb-2 max-h-[42vh] overflow-y-auto">
        {activeTab === "object" && hasSelection && (
          <div className="flex justify-center"><ObjectPanel /></div>
        )}
        {activeTab === "time" && (
          <div className="flex justify-center"><TimeControls location={location} /></div>
        )}
        {activeTab === "sky" && (
          <div className="flex flex-col items-center gap-2">
            <ObservabilityPanel weather={weather} celestialObjects={allObjects} weatherError={weatherError} />
            <SkyMapPanel celestialObjects={allObjects} />
            <IssPanel telemetry={null} error={issError} />
            <PassPredictorPanel passes={passes} isLoading={passLoading} error={passError} location={location} />
            <SpaceWeatherPanel {...spaceWeather} />
          </div>
        )}
        {activeTab === "controls" && (
          <div className="flex justify-center gap-2">
            <SideControls
              showOrbits={showOrbits} onOrbitToggle={onOrbitToggle}
              onZoomIn={onZoomIn} onZoomOut={onZoomOut} tleCount={tleCount}
            />
            <SatelliteFilter />
            <SourceInspectorPanel sources={sourceEntries} />
          </div>
        )}
      </div>

      {/* Tab bar */}
      <div className="flex border-t border-soft-white/10 bg-deep-navy/95 backdrop-blur-md">
        {TABS.filter((t) => t.show).map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`flex-1 py-2.5 text-[10px] font-mono tracking-widest transition-colors ${
              activeTab === t.id ? "text-cyan-accent border-t-2 border-cyan-accent -mt-px" : "text-soft-white/35 border-t-2 border-transparent"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function ObservatoryShell() {
  const { location, mode, appMode, currentTime, isLiveMode, setLocation, setMode, setAppMode, setTime } = useObserverStore();
  const [showOrbits, setShowOrbits] = useState(true);
  const [showSkyMap, setShowSkyMap] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>("sky");
  const [pendingSatId, setPendingSatId] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useObserverClock();

  // ── Deep-link restore: /?lat=&lon=&time=&sat= ──────────────────────────────
  useEffect(() => {
    const shared = parseShareParams(window.location.search);
    if (!shared) return;
    setLocation(shared.location);
    if (shared.time) setTime(shared.time);
    if (shared.satId) setPendingSatId(shared.satId);
    // Clean the URL so refreshing/navigating doesn't keep re-applying it.
    window.history.replaceState(null, "", window.location.pathname);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const { objects: planets } = usePlanetPositions(location, currentTime);
  const { error: issError, isLoading: issLoading } = useIss(location);
  const { satellites, tleCount, error: satError, isLoading: satLoading } = useSatellites(location);
  const { weather, error: weatherError, isLoading: weatherLoading } = useWeather(location);
  const { passes, isLoading: passLoading, error: passError } = usePassPrediction(location);
  const spaceWeather = useSpaceWeather();
  const selectedObject = useAppStore((s) => s.selectedObject);
  const selectObject = useAppStore((s) => s.selectObject);
  const enabledCategories = useAppStore((s) => s.enabledSatelliteCategories);

  const iss = satellites.find((s) => s.type === "iss") ?? null;
  const filteredSatellites = satellites.filter(
    (s) => s.type === "iss" || (s.category ? enabledCategories.has(s.category) : true)
  );
  const allObjects = [...planets, ...filteredSatellites];
  const sun = planets.find((o) => o.id === "sun");
  const visibleCount = allObjects.filter((o) => o.isVisible).length;

  // Resolve a deep-linked object selection once its data has loaded.
  useEffect(() => {
    if (!pendingSatId) return;
    const match = allObjects.find((o) => o.id === pendingSatId);
    if (match) {
      selectObject(match);
      setPendingSatId(null);
    }
  }, [pendingSatId, allObjects, selectObject]);

  const sourceEntries: SourceEntry[] = [
    { label: "CelesTrak (TLEs)", status: satLoading ? "loading" : satError ? "error" : "live", detail: tleCount > 0 ? `${tleCount} sats` : undefined },
    { label: "Open-Notify (ISS)", status: issLoading ? "loading" : issError ? "error" : "live" },
    { label: "Open-Meteo (weather)", status: weatherLoading ? "loading" : weatherError ? "error" : "live" },
    { label: "NASA DONKI (space weather)", status: spaceWeather.isLoading ? "loading" : spaceWeather.error ? "error" : spaceWeather.usingDemoKey ? "demo" : "live" },
    { label: "Astronomy Engine", status: "live", detail: "client-side" },
  ];

  // Orbit trails are recomputed from cached TLEs (no network), but we throttle
  // the "center" timestamp to a 30s bucket so 250ms clock ticks don't trigger
  // 36-point re-propagation 4x/sec for no visible benefit.
  const TRAIL_BUCKET_MS = 30_000;
  const trailCenterTime = new Date(Math.floor(currentTime.getTime() / TRAIL_BUCKET_MS) * TRAIL_BUCKET_MS);

  const selectedIsSatellite =
    selectedObject?.type === "satellite" || selectedObject?.type === "iss";

  const issTrail = useOrbitTrail(showOrbits ? iss?.id ?? null : null, location, trailCenterTime);
  const selectedTrail = useOrbitTrail(
    showOrbits && selectedIsSatellite && selectedObject?.id !== iss?.id ? selectedObject?.id ?? null : null,
    location,
    trailCenterTime
  );

  useEffect(() => {
    if (mode !== "transition") return;
    const t = setTimeout(() => { setMode("observatory"); setAppMode("observatory"); }, 3400);
    return () => clearTimeout(t);
  }, [mode, setMode, setAppMode]);

  // Jump to the object tab automatically once something is selected (mobile only;
  // harmless no-op on desktop since the tray itself is hidden there).
  useEffect(() => {
    if (selectedObject) setMobileTab("object");
  }, [selectedObject?.id]);

  // Zoom — dispatch custom event to the Canvas ZoomController
  const triggerZoom = useCallback((dir: number) => {
    const canvas = document.querySelector("canvas");
    if (canvas) canvas.dispatchEvent(new CustomEvent("zenith-zoom", { detail: { dir } }));
  }, []);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-space-black">
      <AnimatePresence mode="wait">

        {/* ── LANDING ─────────────────────────────────────────────────── */}
        {appMode === "landing" && (
          <motion.div key="landing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }} className="absolute inset-0">
            <LandingPage />
          </motion.div>
        )}

        {/* ── SELECTION ───────────────────────────────────────────────── */}
        {appMode === "selection" && (
          <motion.div key="sel" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.7 }} className="absolute inset-0">
            <LocationSelector onConfirm={(loc) => { setLocation(loc); setAppMode("transition"); }} />
          </motion.div>
        )}

        {/* ── TRANSITION ──────────────────────────────────────────────── */}
        {appMode === "transition" && location && (
          <TransitionScreen key="tr" location={location} />
        )}

        {/* ── OBSERVATORY ─────────────────────────────────────────────── */}
        {appMode === "observatory" && location && (
          <motion.div key="obs" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            transition={{ duration: 1.8, ease: "easeInOut" }} className="absolute inset-0">

            {/* Sky — full screen */}
            <SkyScene
              location={location} planets={planets} satellites={filteredSatellites}
              showOrbitPaths={showOrbits} issTrail={issTrail} selectedTrail={selectedTrail}
              selectedId={selectedObject?.id ?? null}
              currentTime={currentTime} canvasRef={canvasRef}
            />

            {/* ══════════════════════════════════════════════════════════
                DESKTOP (sm and up) — absolute corner layout
            ══════════════════════════════════════════════════════════ */}
            <div className="hidden sm:block pointer-events-none absolute inset-0">

              {/* TOP-LEFT: Observer */}
              <div className="absolute top-4 left-4">
                <ObserverPanel location={location} currentTime={currentTime} sunAltitude={sun?.coordinates.altitude ?? -90} />
              </div>

              {/* TOP-RIGHT: Compass */}
              <div className="absolute top-4 right-4">
                <CompassWidget />
              </div>

              {/* TOP-CENTER: Controls row */}
              <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setAppMode("selection")}
                    className="pointer-events-auto px-3 py-1.5 rounded-sm border border-soft-white/10
                               bg-deep-navy/70 backdrop-blur-sm text-[9px] font-mono text-soft-white/35
                               hover:text-soft-white/70 hover:border-soft-white/25 transition-colors tracking-widest">
                    CHANGE LOCATION
                  </button>
                  <NasaEyesPanel />
                  <button
                    onClick={() => setShowSkyMap((v) => !v)}
                    className={`pointer-events-auto px-3 py-1.5 rounded-sm border text-[9px] font-mono tracking-widest transition-colors ${
                      showSkyMap
                        ? "border-cyan-accent/50 text-cyan-accent bg-cyan-accent/10"
                        : "border-soft-white/10 bg-deep-navy/70 backdrop-blur-sm text-soft-white/35 hover:text-soft-white/70 hover:border-soft-white/25"
                    }`}>
                    SKY MAP
                  </button>
                  <ShareButton location={location} time={currentTime} isLiveMode={isLiveMode} selectedId={selectedObject?.id ?? null} />
                </div>
              </div>

              {/* RIGHT-MIDDLE: Zoom + Orbits controls + satellite filter + passes */}
              <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-end gap-2">
                <SideControls
                  showOrbits={showOrbits}
                  onOrbitToggle={() => setShowOrbits((v) => !v)}
                  onZoomIn={() => triggerZoom(1)}
                  onZoomOut={() => triggerZoom(-1)}
                  tleCount={tleCount}
                />
                <SatelliteFilter />
                <PassPredictorPanel passes={passes} isLoading={passLoading} error={passError} location={location} />
                <SpaceWeatherPanel {...spaceWeather} />
                <SourceInspectorPanel sources={sourceEntries} />
              </div>

              {/* LEFT-MIDDLE: Sky Map (toggleable) */}
              {showSkyMap && (
                <div className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-auto">
                  <SkyMapPanel celestialObjects={allObjects} />
                </div>
              )}

              {/* BOTTOM-LEFT: Selected object info */}
              <div className="absolute bottom-4 left-4 pointer-events-auto">
                <ObjectPanel />
              </div>

              {/* BOTTOM-CENTER: Time machine */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-auto">
                <TimeControls location={location} />
              </div>

              {/* BOTTOM-RIGHT: Observability + ISS */}
              <div className="absolute bottom-4 right-4 flex flex-col gap-2 items-end pointer-events-auto">
                <ObservabilityPanel weather={weather} celestialObjects={allObjects} weatherError={weatherError} />
                <IssPanel telemetry={null} error={issError} />
              </div>

              {/* Empty sky state */}
              {visibleCount === 0 && (
                <div className="absolute bottom-24 left-1/2 -translate-x-1/2">
                  <p className="text-[10px] font-mono text-soft-white/20 tracking-wide text-center">
                    No significant celestial objects currently overhead
                  </p>
                </div>
              )}
            </div>

            {/* ══════════════════════════════════════════════════════════
                MOBILE (below sm) — slim top bar + tabbed bottom tray.
                Avoids stacking 5+ floating panels on a narrow viewport.
            ══════════════════════════════════════════════════════════ */}
            <div className="sm:hidden absolute inset-0 flex flex-col pointer-events-none">

              {/* Top bar: observer + change location, compact single row */}
              <div className="pointer-events-auto flex items-center justify-between gap-2 px-3 pt-3">
                <ObserverPanel location={location} currentTime={currentTime} sunAltitude={sun?.coordinates.altitude ?? -90} />
                <div className="flex items-center gap-1.5 shrink-0">
                  <ShareButton location={location} time={currentTime} isLiveMode={isLiveMode} selectedId={selectedObject?.id ?? null} />
                  <button
                    onClick={() => setAppMode("selection")}
                    className="px-2.5 py-1.5 rounded-sm border border-soft-white/10 bg-deep-navy/70
                               backdrop-blur-sm text-[8px] font-mono text-soft-white/40 tracking-widest shrink-0">
                    CHANGE
                  </button>
                </div>
              </div>

              {/* Spacer = sky area, tap-through */}
              <div className="flex-1" />

              {visibleCount === 0 && (
                <div className="pointer-events-none flex justify-center pb-2">
                  <p className="text-[9px] font-mono text-soft-white/20 tracking-wide text-center px-4">
                    No significant celestial objects currently overhead
                  </p>
                </div>
              )}

              {/* Bottom tray */}
              <MobileTray
                activeTab={mobileTab}
                setActiveTab={setMobileTab}
                hasSelection={!!selectedObject}
                location={location}
                weather={weather}
                weatherError={weatherError}
                allObjects={allObjects}
                issError={issError}
                passes={passes}
                passLoading={passLoading}
                passError={passError}
                showOrbits={showOrbits}
                onOrbitToggle={() => setShowOrbits((v) => !v)}
                onZoomIn={() => triggerZoom(1)}
                onZoomOut={() => triggerZoom(-1)}
                tleCount={tleCount}
                spaceWeather={spaceWeather}
                sourceEntries={sourceEntries}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
