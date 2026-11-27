import type { Goal, LoadZone, Niggle, Session } from '../model';
import {
  ACUTE_DAYS,
  ACWR_DANGER,
  ACWR_SWEET_MAX,
  CHRONIC_DAYS,
  CUTBACK_EVERY_WEEKS,
  CUTBACK_FACTOR,
  FORM_MAX_PCT,
  FORM_MIN_PCT,
  MAX_WEEKLY_RAMP_PCT,
  MIN_DAYS_FOR_RATIO,
  NIGGLE_CAP_DAYS,
  NIGGLE_CAP_FACTOR,
  NIGGLE_CAP_SEVERITY,
  TAPER,
} from './config';

export interface DailyLoadPoint {
  date: string; // YYYY-MM-DD
  dayIndex: number;
  load: number;
  distanceKm: number;
  acute: number;
  chronic: number;
  acwr: number | null;
  form: number;
  zone: LoadZone;
  niggles: Niggle[];
}

export interface WeekSummary {
  weekIndex: number;
  startDate: string;
  endDate: string;
  totalLoad: number;
  totalKm: number;
  endAcute: number;
  endChronic: number;
  endAcwr: number | null;
  endZone: LoadZone;
}

export interface TodayAlert {
  id: string;
  severity: 'bad' | 'warn' | 'info';
  title: string;
  detail: string;
  focusDate?: string;
}

/** Rule 1: Session load = minutes * rpe (arbitrary units). */
export function sessionLoad(session: Pick<Session, 'minutes' | 'rpe'>): number {
  return Math.max(0, session.minutes) * Math.max(0, session.rpe);
}

/** EWMA decay factor lambda = 2 / (N + 1). */
export function ewmaLambda(days: number): number {
  return 2 / (days + 1);
}

/** Classify ACWR into load zone (null / < 21 days -> building). */
export function classifyZone(acwr: number | null, daysOfData: number): LoadZone {
  if (daysOfData < MIN_DAYS_FOR_RATIO || acwr === null) return 'building';
  if (acwr > ACWR_DANGER) return 'danger';
  if (acwr > ACWR_SWEET_MAX) return 'caution';
  return 'sweet';
}

function toDayKey(iso: string): string {
  return iso.slice(0, 10);
}

function addDayKey(dayKey: string, delta: number): string {
  const d = new Date(`${dayKey}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function daysBetween(startKey: string, endKey: string): number {
  const a = new Date(`${startKey}T00:00:00.000Z`).getTime();
  const b = new Date(`${endKey}T00:00:00.000Z`).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

/**
 * Rules 1, 2, 3: Build contiguous daily series from first session (or startsOn) through todayIso.
 * Rest days are zero, not missing.
 * Acute (N=7) and chronic (N=28) use EWMA lambda = 2 / (N + 1).
 * ACWR is null until 21 days of data exist ("building base").
 */
export function computeLoadSeries(
  sessions: Session[],
  niggles: Niggle[],
  todayIso: string,
  startsOnIso?: string,
): DailyLoadPoint[] {
  const todayKey = toDayKey(todayIso);
  const byDay = new Map<string, { load: number; km: number }>();
  let earliestKey = startsOnIso ? toDayKey(startsOnIso) : todayKey;

  for (const s of sessions) {
    const k = toDayKey(s.on);
    if (k < earliestKey) earliestKey = k;
    const prev = byDay.get(k) ?? { load: 0, km: 0 };
    byDay.set(k, {
      load: prev.load + sessionLoad(s),
      km: prev.km + (s.distanceKm ?? 0),
    });
  }

  const nigglesByDay = new Map<string, Niggle[]>();
  for (const n of niggles) {
    const k = toDayKey(n.on);
    const list = nigglesByDay.get(k) ?? [];
    list.push(n);
    nigglesByDay.set(k, list);
  }

  const totalDays = Math.max(1, daysBetween(earliestKey, todayKey) + 1);
  const lambdaA = ewmaLambda(ACUTE_DAYS);
  const lambdaC = ewmaLambda(CHRONIC_DAYS);

  let acute = 0;
  let chronic = 0;
  const points: DailyLoadPoint[] = [];

  for (let i = 0; i < totalDays; i++) {
    const date = addDayKey(earliestKey, i);
    const entry = byDay.get(date) ?? { load: 0, km: 0 };
    if (i === 0) {
      acute = entry.load;
      chronic = entry.load;
    } else {
      acute = lambdaA * entry.load + (1 - lambdaA) * acute;
      chronic = lambdaC * entry.load + (1 - lambdaC) * chronic;
    }

    const daysOfData = i + 1;
    const acwr = daysOfData >= MIN_DAYS_FOR_RATIO && chronic > 0 ? acute / chronic : null;
    const form = chronic - acute;
    const zone = classifyZone(acwr, daysOfData);

    points.push({
      date,
      dayIndex: i,
      load: entry.load,
      distanceKm: entry.km,
      acute,
      chronic,
      acwr,
      form,
      zone,
      niggles: nigglesByDay.get(date) ?? [],
    });
  }

  return points;
}

/** Check if an athlete has an active severity >= 2 niggle within the last 7 days. */
export function hasActiveSevereNiggle(niggles: Niggle[], todayIso: string): boolean {
  const todayKey = toDayKey(todayIso);
  return niggles.some((n) => {
    if (n.resolvedOn) return false;
    if (n.severity < NIGGLE_CAP_SEVERITY) return false;
    const age = daysBetween(toDayKey(n.on), todayKey);
    return age >= 0 && age <= NIGGLE_CAP_DAYS;
  });
}

/**
 * Rule 4 & 5: Allowed load today so that ACWR stays <= 1.3.
 * Solves: (lambdaA * L + (1 - lambdaA) * prevAcute) / (lambdaC * L + (1 - lambdaC) * prevChronic) <= 1.3
 * If an active severity >= 2 niggle exists, caps at 60%.
 */
export function allowedLoadToday(
  prevAcute: number,
  prevChronic: number,
  hasSevereNiggle: boolean,
): number {
  const lambdaA = ewmaLambda(ACUTE_DAYS);
  const lambdaC = ewmaLambda(CHRONIC_DAYS);
  const r = ACWR_SWEET_MAX;

  const denom = lambdaA - r * lambdaC;
  const numer = r * (1 - lambdaC) * prevChronic - (1 - lambdaA) * prevAcute;
  const rawMax = denom > 0 ? Math.max(0, numer / denom) : 0;
  const capped = hasSevereNiggle ? rawMax * NIGGLE_CAP_FACTOR : rawMax;
  return Math.max(0, Math.round(capped));
}

/** Rule 4: Next week's safe distance cap (+10% max ramp, every 4th week 75% cut-back). */
export function nextWeekDistanceCap(prevWeekKm: number, weekNumber: number): number {
  if (prevWeekKm <= 0) return 0;
  if (weekNumber > 0 && weekNumber % CUTBACK_EVERY_WEEKS === 0) {
    return Number((prevWeekKm * CUTBACK_FACTOR).toFixed(1));
  }
  return Number((prevWeekKm * (1 + MAX_WEEKLY_RAMP_PCT / 100)).toFixed(1));
}

/** Rule 5: Taper plan for the final 14 days before a race: 70% then 50% of peak week volume. */
export function planTaperWeeks(peakWeekVolume: number): [number, number] {
  return [
    Number((peakWeekVolume * TAPER[0]).toFixed(1)),
    Number((peakWeekVolume * TAPER[1]).toFixed(1)),
  ];
}

/** Rule 3: Race-day form readiness check (+5% to +15% of chronic). */
export function formReadiness(form: number, chronic: number): 'ready' | 'fatigued' | 'fresh' {
  if (chronic <= 0) return 'fatigued';
  const pct = (form / chronic) * 100;
  if (pct >= FORM_MIN_PCT && pct <= FORM_MAX_PCT) return 'ready';
  if (pct < FORM_MIN_PCT) return 'fatigued';
  return 'fresh';
}

/** Group daily series into 7-day rolling weeks (oldest to newest). */
export function buildWeeklySummary(series: DailyLoadPoint[]): WeekSummary[] {
  const weeks: WeekSummary[] = [];
  for (let i = 0; i < series.length; i += 7) {
    const slice = series.slice(i, i + 7);
    if (slice.length === 0) continue;
    const last = slice[slice.length - 1];
    weeks.push({
      weekIndex: weeks.length + 1,
      startDate: slice[0].date,
      endDate: last.date,
      totalLoad: Math.round(slice.reduce((s, d) => s + d.load, 0)),
      totalKm: Number(slice.reduce((s, d) => s + d.distanceKm, 0).toFixed(1)),
      endAcute: Number(last.acute.toFixed(1)),
      endChronic: Number(last.chronic.toFixed(1)),
      endAcwr: last.acwr !== null ? Number(last.acwr.toFixed(2)) : null,
      endZone: last.zone,
    });
  }
  return weeks;
}

/** Build TodayPanel alerts for the active athlete. */
export function buildTodayItems(
  series: DailyLoadPoint[],
  niggles: Niggle[],
  goal: Goal | null,
  todayIso: string,
): TodayAlert[] {
  const alerts: TodayAlert[] = [];
  const latest = series[series.length - 1];
  const severeNiggle = hasActiveSevereNiggle(niggles, todayIso);

  if (latest) {
    if (latest.zone === 'building') {
      alerts.push({
        id: 'acwr-building',
        severity: 'info',
        title: `Building base (${series.length}/${MIN_DAYS_FOR_RATIO} days)`,
        detail: 'ACWR ratio unlocks at 21 days of training history.',
        focusDate: latest.date,
      });
    } else if (latest.zone === 'danger') {
      alerts.push({
        id: 'acwr-danger',
        severity: 'bad',
        title: `ACWR ${latest.acwr?.toFixed(2)} — Danger zone`,
        detail: `Acute ${Math.round(latest.acute)} vs chronic ${Math.round(latest.chronic)}. Back off load today.`,
        focusDate: latest.date,
      });
    } else if (latest.zone === 'caution') {
      alerts.push({
        id: 'acwr-caution',
        severity: 'warn',
        title: `ACWR ${latest.acwr?.toFixed(2)} — Caution zone`,
        detail: `Above 1.30 sweet spot ceiling. Keep today easy.`,
        focusDate: latest.date,
      });
    } else {
      alerts.push({
        id: 'acwr-sweet',
        severity: 'info',
        title: `ACWR ${latest.acwr?.toFixed(2)} — Sweet spot`,
        detail: `Acute ${Math.round(latest.acute)} · Chronic ${Math.round(latest.chronic)}`,
        focusDate: latest.date,
      });
    }

    const cap = allowedLoadToday(latest.acute, latest.chronic, severeNiggle);
    alerts.push({
      id: 'safe-cap',
      severity: severeNiggle ? 'warn' : 'info',
      title: `Safe load cap today: ${cap} AU`,
      detail: severeNiggle ? 'Capped at 60% due to active severity-2+ niggle.' : 'Keeps ACWR at or below 1.30.',
      focusDate: latest.date,
    });
  }

  const activeNiggles = niggles.filter((n) => !n.resolvedOn);
  if (activeNiggles.length > 0) {
    const top = activeNiggles[activeNiggles.length - 1];
    alerts.push({
      id: `niggle-${top.id}`,
      severity: top.severity >= NIGGLE_CAP_SEVERITY ? 'bad' : 'warn',
      title: `Active niggle: ${top.area} (sev ${top.severity})`,
      detail: top.severity >= 2 ? '60% load cap active for 7 days.' : 'Monitor during warm-up.',
      focusDate: toDayKey(top.on),
    });
  }

  if (goal?.eventOn) {
    const daysLeft = daysBetween(toDayKey(todayIso), toDayKey(goal.eventOn));
    if (daysLeft >= 0) {
      const weeksLeft = (daysLeft / 7).toFixed(1);
      const taperIn = Math.max(0, daysLeft - 14);
      alerts.push({
        id: 'race-countdown',
        severity: 'info',
        title: `${goal.title}: ${daysLeft}d (${weeksLeft} wks)`,
        detail: taperIn > 0 ? `Taper (70% / 50%) starts in ${taperIn} days.` : 'Taper window active now.',
        focusDate: latest?.date,
      });
    }
  }

  return alerts.slice(0, 5);
}
