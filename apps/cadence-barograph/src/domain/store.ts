import type { DataStore } from '@x10/shared/data';

import type { Goal, Niggle, Schema, Session, Sport, ZoneShare } from '../model';
import { computeLoadSeries } from './rules';

export class RuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RuleError';
  }
}

export interface AthleteSnapshot {
  goals: Goal[];
  sessions: Session[];
  niggles: Niggle[];
  zoneShares: ZoneShare[];
}

export async function loadSnapshot(store: DataStore<Schema>, ownerSub: string): Promise<AthleteSnapshot> {
  const [allGoals, allSessions, allNiggles, allZones] = await Promise.all([
    store.repo('Goal').list(),
    store.repo('Session').list(),
    store.repo('Niggle').list(),
    store.repo('ZoneShare').list(),
  ]);

  return {
    goals: allGoals.filter((g) => g.ownerSub === ownerSub),
    sessions: allSessions.filter((s) => s.ownerSub === ownerSub).sort((a, b) => a.on.localeCompare(b.on)),
    niggles: allNiggles.filter((n) => n.ownerSub === ownerSub).sort((a, b) => a.on.localeCompare(b.on)),
    // Coach / club view only sees own or explicitly shared zones
    zoneShares: allZones.filter((z) => z.ownerSub === ownerSub || z.shared),
  };
}

export async function logSession(
  store: DataStore<Schema>,
  actor: { sub: string; displayName: string },
  input: {
    goalId: string;
    on: string;
    sport: Sport;
    minutes: number;
    rpe: number;
    distanceKm?: number | null;
    note?: string | null;
  },
): Promise<Session> {
  if (input.minutes < 5 || input.minutes > 600) throw new RuleError('Minutes must be between 5 and 600.');
  if (input.rpe < 1 || input.rpe > 10) throw new RuleError('RPE must be between 1 and 10.');

  const created = await store.repo('Session').create({
    goalId: input.goalId,
    ownerSub: actor.sub,
    on: input.on,
    sport: input.sport,
    minutes: Math.round(input.minutes),
    rpe: Math.round(input.rpe),
    distanceKm: input.distanceKm ?? null,
    note: input.note?.trim() ? input.note.trim() : null,
  });

  // Update the athlete's ZoneShare row with the latest zone & ACWR
  const allSessions = (await store.repo('Session').list()).filter((s) => s.ownerSub === actor.sub);
  const allNiggles = (await store.repo('Niggle').list()).filter((n) => n.ownerSub === actor.sub);
  const series = computeLoadSeries(allSessions, allNiggles, input.on);
  const latest = series[series.length - 1];
  if (latest) {
    const zones = (await store.repo('ZoneShare').list()).filter((z) => z.ownerSub === actor.sub);
    if (zones.length > 0) {
      await store.repo('ZoneShare').update(zones[0].id, {
        on: input.on,
        zone: latest.zone,
        acwr: latest.acwr !== null ? Number(latest.acwr.toFixed(2)) : null,
      });
    } else {
      await store.repo('ZoneShare').create({
        ownerSub: actor.sub,
        ownerName: actor.displayName,
        on: input.on,
        zone: latest.zone,
        acwr: latest.acwr !== null ? Number(latest.acwr.toFixed(2)) : null,
        shared: true,
      });
    }
  }

  return created;
}

export async function logNiggle(
  store: DataStore<Schema>,
  ownerSub: string,
  input: { on: string; area: string; severity: number },
): Promise<Niggle> {
  const area = input.area.trim();
  if (area.length < 2) throw new RuleError('Area must be at least 2 characters.');
  if (input.severity < 1 || input.severity > 3) throw new RuleError('Severity must be 1, 2, or 3.');
  return store.repo('Niggle').create({
    ownerSub,
    on: input.on,
    area,
    severity: Math.round(input.severity),
    resolvedOn: null,
  });
}

export async function resolveNiggle(
  store: DataStore<Schema>,
  niggleId: string,
  resolvedOn: string,
): Promise<void> {
  await store.repo('Niggle').update(niggleId, { resolvedOn });
}

export async function toggleZoneShare(
  store: DataStore<Schema>,
  zoneShare: ZoneShare,
  shared: boolean,
): Promise<void> {
  await store.repo('ZoneShare').update(zoneShare.id, { shared });
}
