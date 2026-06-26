"use client";

import { useEffect, useState } from "react";
import {
  getOrFetchTles,
  computeOrbitTrail,
  findTleBySatId,
  OrbitTrailPoint,
} from "@/services/celestrak/satelliteService";
import { ObserverLocation } from "@/types/observer";

/**
 * Computes a past/future orbit trail (look-angle path over ~one orbital
 * period) for a given satellite/ISS object id. Reuses the already-cached
 * TLE set from useSatellites — this never triggers its own network fetch.
 */
export function useOrbitTrail(
  objectId: string | null,
  location: ObserverLocation | null,
  centerDate: Date
): OrbitTrailPoint[] {
  const [trail, setTrail] = useState<OrbitTrailPoint[]>([]);

  useEffect(() => {
    if (!objectId || !location) {
      setTrail([]);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const tles = await getOrFetchTles();
        const tle = findTleBySatId(tles, objectId);
        if (!tle) {
          if (!cancelled) setTrail([]);
          return;
        }
        const points = computeOrbitTrail(tle, location, centerDate);
        if (!cancelled) setTrail(points);
      } catch {
        if (!cancelled) setTrail([]);
      }
    })();

    return () => { cancelled = true; };
    // centerDate intentionally rounded to the minute-ish via caller to avoid
    // re-running this on every render; see ObservatoryShell usage.
  }, [objectId, location?.latitude, location?.longitude, location?.elevation, centerDate]);

  return trail;
}
