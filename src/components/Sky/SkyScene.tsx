"use client";
import { Suspense, useRef, useCallback } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import Starfield from "./Starfield";
import CelestialObjects from "./CelestialObjects";
import DeepSpaceObjects from "./DeepSpaceObjects";
import { CelestialObject } from "@/types/celestial";
import { OrbitTrailPoint } from "@/services/celestrak/satelliteService";
import { ObserverLocation } from "@/types/observer";
import { describeSkyState } from "@/utils/time";

const SKY_BG: Record<ReturnType<typeof describeSkyState>, string> = {
  day: "#1a3f80", sunset: "#281530", twilight: "#0c1320", night: "#05070B",
};

// Zoom controller inside Canvas (needs access to Three.js camera)
function ZoomController({ controlsRef }: { controlsRef: React.RefObject<OrbitControlsImpl> }) {
  const { camera } = useThree();
  const zoom = useCallback((factor: number) => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;
    // Adjust FOV for zoom-in effect (lower FOV = zoomed in)
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = Math.max(15, Math.min(90, cam.fov * factor));
    cam.updateProjectionMatrix();
  }, [camera, controlsRef]);

  // Expose zoom via a custom event so the parent can call it
  useThree(({ gl }) => {
    const handler = (e: Event) => {
      const dir = (e as CustomEvent<{ dir: number }>).detail.dir;
      zoom(dir > 0 ? 0.8 : 1.25);
    };
    gl.domElement.addEventListener("zenith-zoom", handler);
    return () => gl.domElement.removeEventListener("zenith-zoom", handler);
  });

  return null;
}

interface SkySceneProps {
  location: ObserverLocation;
  planets: CelestialObject[];
  satellites: CelestialObject[];
  showOrbitPaths: boolean;
  issTrail?: OrbitTrailPoint[];
  selectedTrail?: OrbitTrailPoint[];
  selectedId?: string | null;
  currentTime: Date;
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
}

export default function SkyScene({
  location, planets, satellites, showOrbitPaths, issTrail, selectedTrail, selectedId, currentTime, canvasRef,
}: SkySceneProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const sun = planets.find((o) => o.id === "sun");
  const skyState = describeSkyState(sun?.coordinates.altitude ?? -90);
  const bgColor = SKY_BG[skyState];

  const visiblePlanets = skyState === "day"
    ? planets.filter((o) => o.type === "sun" || o.type === "moon")
    : planets;

  return (
    <div className="relative w-full h-full" style={{ background: bgColor, transition: "background 4s ease" }}>
      <Canvas
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        dpr={[1, 2]}
        ref={canvasRef as React.RefObject<HTMLCanvasElement>}
      >
        <Suspense fallback={null}>
          <PerspectiveCamera makeDefault position={[0, 0, 0.1]} fov={70} near={0.01} far={500} />
          <OrbitControls
            ref={controlsRef}
            enablePan={false}
            enableZoom={false}
            rotateSpeed={0.4}
            target={[0, 0, -1]}
            enableDamping
            dampingFactor={0.07}
          />
          <ZoomController controlsRef={controlsRef} />
          {skyState !== "day" && <Starfield location={location} />}
          <CelestialObjects
            planets={visiblePlanets} satellites={satellites} showOrbitPaths={showOrbitPaths}
            issTrail={issTrail} selectedTrail={selectedTrail} selectedId={selectedId}
          />
          {skyState !== "day" && (
            <DeepSpaceObjects location={location} currentTime={currentTime} />
          )}
          <ambientLight intensity={0.1} />
        </Suspense>
      </Canvas>
    </div>
  );
}
