import { describe, expect, it } from 'vitest';

import type { Niggle, Session } from '../model';
import {
  allowedLoadToday,
  buildWeeklySummary,
  computeLoadSeries,
  ewmaLambda,
  nextWeekDistanceCap,
  planTaperWeeks,
  sessionLoad,
} from './rules';

function makeSession(dayOffset: number, minutes: number, rpe: number, distanceKm = 8): Session {
  const d = new Date('2026-11-26T00:00:00.000Z');
  d.setUTCDate(d.getUTCDate() + dayOffset);
  return {
    id: `s-${dayOffset}`,
    goalId: 'g1',
    ownerSub: 'u1',
    on: d.toISOString(),
    sport: 'run',
    minutes,
    rpe,
    distanceKm,
    note: null,
  };
}

describe('Cadence Barograph pure domain rules', () => {
  it('AC1: computes EWMA acute (N=7), chronic (N=28), and ACWR for a spike week', () => {
    const sessions: Session[] = [];
    // 15 steady weeks (105 days) at 200 AU/day, then 7 spike days at 450 AU/day
    for (let d = -111; d <= -7; d++) {
      sessions.push(makeSession(d, 40, 5, 8)); // 200 AU
    }
    for (let d = -6; d <= 0; d++) {
      sessions.push(makeSession(d, 75, 8, 14)); // 600 AU
    }

    const series = computeLoadSeries(sessions, [], '2026-11-26T00:00:00.000Z');
    const last = series[series.length - 1];

    // Manual EWMA check
    const lA = ewmaLambda(7);
    const lC = ewmaLambda(28);
    let a = 200;
    let c = 200;
    for (let i = 1; i < series.length; i++) {
      const load = series[i].load;
      a = lA * load + (1 - lA) * a;
      c = lC * load + (1 - lC) * c;
    }

    expect(last.acute).toBeCloseTo(a, 5);
    expect(last.chronic).toBeCloseTo(c, 5);
    expect(last.acwr).toBeCloseTo(a / c, 5);
    expect(last.acwr!).toBeGreaterThan(1.5);
    expect(last.zone).toBe('danger');
  });

  it('AC2: athlete with 15 days of data sees building base and null ratio', () => {
    const sessions: Session[] = [];
    for (let d = -14; d <= 0; d++) {
      sessions.push(makeSession(d, 30, 5, 5));
    }
    const series = computeLoadSeries(sessions, [], '2026-11-26T00:00:00.000Z');
    expect(series.length).toBe(15);
    const last = series[series.length - 1];
    expect(last.acwr).toBeNull();
    expect(last.zone).toBe('building');
  });

  it('AC3: allowedLoadToday keeps ACWR <= 1.3 and severity-2 niggle caps at 60%', () => {
    const prevAcute = 220;
    const prevChronic = 200;
    const cap = allowedLoadToday(prevAcute, prevChronic, false);
    const niggleCap = allowedLoadToday(prevAcute, prevChronic, true);

    expect(Math.abs(niggleCap - cap * 0.6)).toBeLessThanOrEqual(1);

    // Verify applying cap keeps ACWR <= 1.305 (rounding tolerance)
    const lA = ewmaLambda(7);
    const lC = ewmaLambda(28);
    const nextA = lA * cap + (1 - lA) * prevAcute;
    const nextC = lC * cap + (1 - lC) * prevChronic;
    expect(nextA / nextC).toBeLessThanOrEqual(1.305);
  });

  it('AC4: taper for a race in 14 days is 70% then 50% of peak week volume', () => {
    const [w1, w2] = planTaperWeeks(60);
    expect(w1).toBe(42);
    expect(w2).toBe(30);
  });

  it('AC5: weekly summary endAcute matches the daily series acute figure', () => {
    const sessions: Session[] = [];
    for (let d = -27; d <= 0; d++) {
      if (d % 2 === 0) sessions.push(makeSession(d, 45, 6, 9));
    }
    const series = computeLoadSeries(sessions, [], '2026-11-26T00:00:00.000Z');
    const weeks = buildWeeklySummary(series);
    const lastWeek = weeks[weeks.length - 1];
    const lastDay = series[series.length - 1];
    expect(lastWeek.endAcute).toBeCloseTo(Number(lastDay.acute.toFixed(1)), 5);
  });

  it('enforces 10% weekly ramp and 75% cutback every 4th week', () => {
    expect(nextWeekDistanceCap(40, 2)).toBe(44);
    expect(nextWeekDistanceCap(40, 4)).toBe(30);
    expect(sessionLoad({ minutes: 50, rpe: 6 })).toBe(300);
  });

  it('treats rest days as zero, not missing', () => {
    const s1 = makeSession(-2, 40, 5);
    const s2 = makeSession(0, 40, 5);
    const niggles: Niggle[] = [];
    const series = computeLoadSeries([s1, s2], niggles, '2026-11-26T00:00:00.000Z');
    expect(series.length).toBe(3);
    expect(series[1].load).toBe(0);
  });
});
