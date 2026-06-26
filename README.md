# Project Zenith — The Celestial Eye

An observer-based real-time celestial observatory. Pick a location on Earth, and the application transitions into a sky simulation showing real, currently-overhead celestial objects — Sun, Moon, planets, stars, constellations, and the ISS — computed from actual astronomical algorithms, not stock data.

## Status

This is a **foundational slice**, not the finished competition build. It implements Tier-1 data correctness end-to-end (real observer math, real ISS telemetry, a real star catalog) and a working three-mode flow (select → transition → observatory), but several Tier 1/2/3 items from the original spec are intentionally not yet built — see **Known Limitations** below before treating this as submission-ready.

## What's real vs. approximated

- **Sun, Moon, planet positions** — fully real. Computed via `astronomy-engine` (VSOP87/ELP2000-based), relative to the actual observer lat/long/elevation and current time. Not mocked, not hardcoded.
- **Star positions** — real equatorial coordinates (RA/Dec/magnitude) for ~40 named bright stars across Orion, Ursa Major, Cassiopeia, Scorpius, and Leo, converted to observer-relative alt/az live. This is a curated subset, accurate to a few arcminutes — not the full Yale Bright Star Catalog. Background depth stars are procedural (clearly separated in code from the real catalog).
- **ISS position** — real, live, from Open Notify, polled every 5s. The alt/az shown is a spherical-trigonometry approximation from ground lat/long + a fixed ~408km altitude assumption, not true SGP4 orbit propagation. Good for "is it overhead, roughly which direction" — not for precise rise/set prediction.
- **Constellation lines** — real star-to-star connections matching actual constellation shapes for the five constellations included.

## Tech Stack

- **Framework:** Next.js 14 (App Router) + TypeScript (strict mode, no `any`)
- **Styling:** TailwindCSS, custom color tokens matching the spec's design system
- **3D:** Three.js via React Three Fiber + drei
- **Astronomy:** `astronomy-engine` (no API key, no network call — pure computation)
- **Maps:** Leaflet + react-leaflet (CARTO dark tiles, no API key)
- **State:** Zustand (`observerStore` for observer/time/mode, `appStore` for UI selection state)
- **Animation:** Framer Motion for the mode-transition sequence

No backend, no database, no auth — per the spec's "things not required" list.

## Architecture

```
src/
  app/                  Next.js routes, layout, global styles
  components/
    LocationSelector/   Mode 1: minimal map, click to become the observer
    Sky/                Mode 2: Three.js scene, starfield, object markers
    Telemetry/          Observer / object / ISS info panels
    Layout/             ObservatoryShell — orchestrates mode transitions
  services/
    astronomy/          Wraps astronomy-engine; only file that imports it directly
    openNotify/          ISS position fetch + error handling
    celestrak/           (scaffolded, not yet implemented — see Limitations)
  stores/               Zustand stores (observer state, UI state)
  hooks/                useObserverClock, usePlanetPositions, useIss
  types/                CelestialObject, ObserverState, etc. — the normalization layer
  constants/            Colors, update intervals, star catalog, API endpoints
  utils/                Pure functions: coordinate math, time formatting
```

Every external data source (astronomy-engine, Open Notify) is normalized into the shared `CelestialObject` shape before it reaches any UI component — components never touch raw library or API responses.

## Installation

```bash
git clone <your-repo-url>
cd zenith-observatory
npm install
npm run dev
```

Open http://localhost:3000.

## Environment Variables

**None required.** Open Notify and Celestrak are unauthenticated public APIs; astronomy-engine runs entirely client-side with no network call. The reverse-geocoding label lookup (Nominatim) is also keyless and best-effort — it never blocks the observer flow if it fails.

## Development Commands

```bash
npm run dev     # local dev server
npm run build   # production build (also runs strict type-checking)
npm run start   # serve the production build
```

## Deployment

Built with standard Next.js — deploys to Vercel or Netlify with zero config. No environment variables to set.

## Known Limitations (read before submitting)

- **No satellite tracking beyond the ISS.** `services/celestrak/` is scaffolded but empty — Tier-1 "ISS support" is done, but the broader satellite layer (Starlink etc.) from Tier 2/3 is not implemented. That needs `satellite.js` (SGP4) fed by a fetched TLE set from Celestrak.
- **ISS position is an approximation**, not SGP4 propagation — see above. Fine for a visual "where is it now," not for precise pass predictions.
- **Star catalog is a curated ~40-star subset**, not the full Bright Star Catalog. Good for the five named constellations; the rest of the sky's background stars are procedural, not real.
- **No Moon phase visual** (3D sphere with terminator) — current Moon marker is a flat glow dot like the planets. Phase percentage is computed and available in the data layer (`description` field) but not yet rendered visually.
- **No time-scrubbing UI.** The store supports `enterTimeControl()` / `resumeLiveMode()`, but there's no slider/control wired to it yet — Tier 3 "fast-forward simulation" is not built.
- **Mobile layout is untested.** Tailwind responsive classes aren't applied yet; the panel layout will likely overlap on narrow viewports.
- **Two moderate/high transitive npm vulnerabilities remain** (`npm audit`): one in postcss bundled inside Next.js's own build tooling, one in `uuid` pulled in by `@react-three/drei`. Both are build/dev-time, not exploitable through this app's runtime surface — fixing them cleanly requires a Next.js 16 major-version jump, which I haven't done or tested here.
- **No automated tests.**

## Future Improvements

- Real SGP4 satellite propagation via `satellite.js` + Celestrak TLE fetch
- Full Yale Bright Star Catalog swap-in (the `StarCatalogEntry` shape already supports it — see `constants/starCatalog.ts` header comment)
- Moon phase 3D rendering
- Time-control scrubber UI
- Mobile-responsive panel collapsing
- Deep-sky objects (nebulae, galaxies) as a Tier 3 stretch
