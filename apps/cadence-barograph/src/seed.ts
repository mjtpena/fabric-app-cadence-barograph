import type { DataStore } from '@x10/shared/data';
import { addDays } from '@x10/shared/lib';
import type { SeedContext } from '@x10/shared/runtime';

import { computeLoadSeries } from './domain/rules';
import type { Schema, Session } from './model';

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Deterministic seed for Cadence Barograph:
 * 6 club members with up to 16 weeks of sessions:
 * - demo-coach (Alex Rivera): racing in 38 days, taper in 24 days
 * - demo-spike (Sam Taylor): spike week taking ACWR to ~1.62
 * - demo-base (Jordan Lee): 15 days of data ("building base")
 * - demo-niggle (Casey Morgan): active severity-2 niggle
 * - demo-steady (Riley Chen): steady sweet-spot runner
 * - demo-private (Morgan Patel): unshared zone (hidden from coach)
 */
export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const goalRepo = store.repo('Goal');
  const sessRepo = store.repo('Session');
  const niggleRepo = store.repo('Niggle');
  const zoneRepo = store.repo('ZoneShare');

  const members = [
    { sub: ctx.people[0]?.sub ?? 'demo-coach', name: ctx.people[0]?.displayName ?? 'Alex Rivera', profile: 'race', shared: true },
    { sub: ctx.people[1]?.sub ?? 'demo-spike', name: ctx.people[1]?.displayName ?? 'Sam Taylor', profile: 'spike', shared: true },
    { sub: ctx.people[2]?.sub ?? 'demo-base', name: ctx.people[2]?.displayName ?? 'Jordan Lee', profile: 'base', shared: true },
    { sub: ctx.people[3]?.sub ?? 'demo-niggle', name: ctx.people[3]?.displayName ?? 'Casey Morgan', profile: 'niggle', shared: true },
    { sub: 'demo-steady', name: 'Riley Chen', profile: 'steady', shared: true },
    { sub: 'demo-private', name: 'Morgan Patel', profile: 'private', shared: false },
  ] as const;

  for (let mIdx = 0; mIdx < members.length; mIdx++) {
    const m = members[mIdx];
    const rand = seededRand(1110 + mIdx * 97);
    const totalDays = m.profile === 'base' ? 15 : 112; // 16 weeks = 112 days
    const startsOn = addDays(ctx.now, -(totalDays - 1));

    const goal = await goalRepo.create({
      ownerSub: m.sub,
      ownerName: m.name,
      title:
        m.profile === 'race'
          ? 'Harbour Half Marathon'
          : m.profile === 'spike'
            ? 'Autumn 10K PB'
            : m.profile === 'base'
              ? 'First 5K Consistency'
              : 'Spring Trail Half',
      kind: m.profile === 'base' ? 'consistency' : 'race',
      eventOn: m.profile === 'race' ? addDays(ctx.now, 38) : m.profile === 'base' ? null : addDays(ctx.now, 52),
      targetKm: m.profile === 'race' ? 21.1 : m.profile === 'spike' ? 10 : 15,
      startsOn,
      status: 'active',
    });

    const createdSessions: Session[] = [];
    for (let d = -(totalDays - 1); d <= 0; d++) {
      const dow = ((d % 7) + 7) % 7;
      // Rest on Mondays (dow === 1) and Fridays (dow === 5) unless spike week
      const isSpikeWeek = m.profile === 'spike' && d >= -6;
      if (!isSpikeWeek && (dow === 1 || dow === 5)) continue;

      let minutes = 40 + Math.round(rand() * 18);
      let rpe = 5 + Math.round(rand() * 1.5);
      let km = Number((minutes / 5.6).toFixed(1));

      if (m.profile === 'spike') {
        if (isSpikeWeek) {
          minutes = 76 + Math.round(rand() * 12);
          rpe = 8;
          km = Number((minutes / 5.0).toFixed(1));
        } else {
          minutes = 38;
          rpe = 5;
          km = 7.0;
        }
      } else if (m.profile === 'base') {
        minutes = 28 + Math.round(rand() * 10);
        rpe = 4 + Math.round(rand());
        km = Number((minutes / 6.2).toFixed(1));
      } else if (dow === 0) {
        // Sunday long run
        minutes = 72 + Math.round(rand() * 14);
        rpe = 6;
        km = Number((minutes / 5.5).toFixed(1));
      }

      const s = await sessRepo.create({
        goalId: goal.id,
        ownerSub: m.sub,
        on: addDays(ctx.now, d),
        sport: dow === 3 ? 'strength' : 'run',
        minutes,
        rpe,
        distanceKm: dow === 3 ? null : km,
        note: isSpikeWeek ? 'High-intensity build block' : null,
      });
      createdSessions.push(s);
    }

    const createdNiggles = [];
    if (m.profile === 'niggle') {
      createdNiggles.push(
        await niggleRepo.create({
          ownerSub: m.sub,
          on: addDays(ctx.now, -2),
          area: 'Left Achilles',
          severity: 2,
          resolvedOn: null,
        }),
      );
    } else if (m.profile === 'race') {
      createdNiggles.push(
        await niggleRepo.create({
          ownerSub: m.sub,
          on: addDays(ctx.now, -24),
          area: 'Right calf tightness',
          severity: 1,
          resolvedOn: addDays(ctx.now, -18),
        }),
      );
    }

    const nowIso = ctx.now.toISOString();
    const series = computeLoadSeries(createdSessions, createdNiggles, nowIso, startsOn);
    const latest = series[series.length - 1];
    await zoneRepo.create({
      ownerSub: m.sub,
      ownerName: m.name,
      on: nowIso,
      zone: latest?.zone ?? 'building',
      acwr: latest?.acwr !== null && latest?.acwr !== undefined ? Number(latest.acwr.toFixed(2)) : null,
      shared: m.shared,
    });
  }
}
