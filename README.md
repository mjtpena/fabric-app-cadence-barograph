# Cadence Barograph

A running-club training log that turns every session into session-RPE load, traces chronic fitness (CTL) against acute fatigue (ATL) on a brass recording barograph, keeps weekly ramps inside safe rules, plans the 14-day race taper, and tightens the plan after a niggle.

![Screenshot](apps/cadence-barograph/docs/screenshot.png)


## This repository

```text
apps/cadence-barograph/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem & standard

Runners preparing for a goal race either ramp too quickly and pick up an overuse injury, or ramp so cautiously that race day arrives untrained. Cadence Barograph applies exponentially weighted moving averages (EWMA, λ = 2 / (N + 1) for N = 7 acute and N = 28 chronic) and the Acute:Chronic Workload Ratio (ACWR) sweet-spot model (0.8–1.3 sweet spot, >1.3 caution, >1.5 danger) with a 21-day base-building gate.

## What it looks like

A glass-cased brass recording barograph on a mahogany plinth (HTML5 Canvas with smooth nib animation, plus a complete unrolled-paper SVG fallback for `?nowebgl` and reduced motion). The broad ink ribbon traces CTL while the counterweighted brass nib sweeps ATL across amber and crimson danger bands, with brass pinpricks marking niggles. Five lenses (`ACWR zone`, `CTL/ATL`, `Taper`, `Niggles`, `Countdown`), Athlete/Coach view-as switching, a `Today` panel, and four tools (**Log**, **Tide table**, **Breakwater**, **Race card**) pair with an accessible **List** weeks table.

## Prerequisites

- Microsoft Fabric workspace with the Fabric Apps workload enabled on a capacity
- Workspace Edit permission
- Node.js 20+

## Run locally

```bash
# From repo root
npm install

# Demo mode (offline seed + persona switcher on port 5342)
cd apps/cadence-barograph && npm run dev

# Connected to Fabric
npm run dev:fabric
```

## Deploy

```bash
cd apps/cadence-barograph
npx rayfin up --workspace-id <your-workspace-id>
```

## Seed

```bash
cd apps/cadence-barograph
npm run seed:fabric -- --admin-email you@org.com
```

## How it works

| Entity | Key fields | Row security |
| --- | --- | --- |
| `Goal` | `ownerSub`, `title`, `kind`, `eventOn?`, `targetKm?`, `startsOn`, `status` | Read & write: `claims.sub.eq(item.ownerSub)` |
| `Session` | `goalId`, `ownerSub`, `on`, `sport`, `minutes`, `rpe`, `distanceKm?`, `note?` | Read & write: `claims.sub.eq(item.ownerSub)` |
| `Niggle` | `ownerSub`, `on`, `area`, `severity`, `resolvedOn?` | Read & write: `claims.sub.eq(item.ownerSub)` |
| `ZoneShare` | `ownerSub`, `ownerName`, `on`, `zone`, `acwr?`, `shared` | Write: owner; Read: `claims.sub.eq(item.ownerSub).or(item.shared.eq(true))` |

Pure domain rules in `src/domain/rules.ts` compute session load (`minutes × rpe`), zero-filled daily series, EWMA acute/chronic/ACWR, `allowedLoadToday` (clamped to ACWR ≤ 1.3 and 60% on severity-2+ niggles), 10% weekly ramp / 4th-week 75% cut-back, and `[0.7, 0.5]` 14-day race taper.

## Known limits

- Zone sharing is also filtered in `src/domain/store.ts` to guarantee coach privacy in both demo and Fabric modes.
- Cadence Barograph supports training load planning and is not medical or physiotherapy advice.

## Later

- Wearable GPX/FIT import for automatic distance and duration pre-fill.
- Multi-race season calendar with intermediate B-races.

## Gallery

**Title:** 12 Days of Fabric Apps: Day 11.10 – Cadence Barograph

**Blurb:** Turn your running club's training log into a glass-cased brass recording barograph. Cadence Barograph converts every run into session-RPE load, traces 28-day chronic fitness against 7-day acute spikes across amber and crimson ACWR bands, and clamps daily load when a niggle strikes. Athletes keep their session notes private while sharing only their load zone with the club coach. Built by Datachain Consulting for AI at Work.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
