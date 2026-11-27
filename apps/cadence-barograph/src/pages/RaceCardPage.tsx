import { Printer } from 'lucide-react';
import { useCallback, useMemo } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Button,
  DataState,
  PageHeader,
  Section,
  Stat,
  StatStrip,
} from '@x10/shared/ui';

import { FORM_MAX_PCT, FORM_MIN_PCT } from '../domain/config';
import { buildWeeklySummary, computeLoadSeries, formReadiness, planTaperWeeks } from '../domain/rules';
import { loadSnapshot } from '../domain/store';
import type { Schema } from '../model';

export function RaceCardPage() {
  const { store, me } = useApp<Schema>();
  const now = useMemo(() => new Date().toISOString(), []);

  const load = useCallback(() => loadSnapshot(store, me.sub), [store, me.sub]);
  const state = useAsync(load, [load]);

  const goals = state.data?.goals ?? [];
  const sessions = state.data?.sessions ?? [];
  const niggles = state.data?.niggles ?? [];
  const activeGoal = goals[0] ?? null;

  const series = useMemo(
    () => computeLoadSeries(sessions, niggles, now, activeGoal?.startsOn),
    [sessions, niggles, now, activeGoal],
  );
  const weeks = useMemo(() => buildWeeklySummary(series), [series]);
  const latest = series[series.length - 1];
  const peakWeekKm = weeks.reduce((m, w) => Math.max(m, w.totalKm), 0);
  const [taperW1, taperW2] = planTaperWeeks(peakWeekKm || 40);
  const readiness = latest ? formReadiness(latest.form, latest.chronic) : 'fatigued';

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <PageHeader
        title="Race card"
        actions={
          <Button variant="secondary" className="print:hidden" onClick={() => window.print()}>
            <Printer className="mr-1.5 h-4 w-4" />
            Print race card
          </Button>
        }
      />

      <DataState state={state}>
        {() => (
          <>
            <StatStrip>
              <Stat label="Target event" value={activeGoal?.title ?? 'No active race'} hint={activeGoal?.eventOn ? activeGoal.eventOn.slice(0, 10) : 'Open-ended'} />
              <Stat label="Peak week volume" value={`${peakWeekKm.toFixed(1)} km`} />
              <Stat label="Taper W-2 / W-1" value={`${taperW1} / ${taperW2} km`} hint="70% then 50% of peak" />
              <Stat label="Form readiness" value={readiness} hint={`Target +${FORM_MIN_PCT}% to +${FORM_MAX_PCT}% CTL`} />
            </StatStrip>

            <Section title="Final 14-day taper checklist">
              <ul className="list-disc space-y-2 pl-5 text-sm text-fg">
                <li>Two weeks out (Days 14–8): reduce total volume to 70% of peak ({taperW1} km) while keeping race-pace strides.</li>
                <li>Race week (Days 7–1): reduce total volume to 50% of peak ({taperW2} km) so form rises into the +{FORM_MIN_PCT}% to +{FORM_MAX_PCT}% CTL window.</li>
                <li>If any severity-2+ niggle appears, hold load at 60% of allowed cap and prioritize sleep and mobility.</li>
              </ul>
            </Section>
          </>
        )}
      </DataState>
    </div>
  );
}
