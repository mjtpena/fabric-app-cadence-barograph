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

import {
  ACWR_DANGER,
  ACWR_SWEET_MAX,
  ACWR_SWEET_MIN,
  CUTBACK_EVERY_WEEKS,
  CUTBACK_FACTOR,
  MAX_WEEKLY_RAMP_PCT,
  NIGGLE_CAP_FACTOR,
  TAPER,
} from '../domain/config';
import { buildWeeklySummary, computeLoadSeries, planTaperWeeks } from '../domain/rules';
import { loadSnapshot, toggleZoneShare } from '../domain/store';
import type { Schema } from '../model';

export function BreakwaterPage() {
  const { store, me } = useApp<Schema>();
  const now = useMemo(() => new Date().toISOString(), []);

  const load = useCallback(() => loadSnapshot(store, me.sub), [store, me.sub]);
  const state = useAsync(load, [load]);

  const goals = state.data?.goals ?? [];
  const sessions = state.data?.sessions ?? [];
  const niggles = state.data?.niggles ?? [];
  const zoneShares = state.data?.zoneShares ?? [];
  const myZone = zoneShares.find((z) => z.ownerSub === me.sub) ?? null;

  const series = useMemo(
    () => computeLoadSeries(sessions, niggles, now, goals[0]?.startsOn),
    [sessions, niggles, now, goals],
  );
  const weeks = useMemo(() => buildWeeklySummary(series), [series]);
  const peakWeekKm = weeks.reduce((m, w) => Math.max(m, w.totalKm), 0);
  const [taperW1, taperW2] = planTaperWeeks(peakWeekKm || 40);

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <PageHeader title="Breakwater" />

      <DataState state={state}>
        {() => (
          <>
            <StatStrip>
              <Stat label="Sweet spot ACWR" value={`${ACWR_SWEET_MIN}–${ACWR_SWEET_MAX}`} hint={`Danger > ${ACWR_DANGER}`} />
              <Stat label="Max weekly ramp" value={`+${MAX_WEEKLY_RAMP_PCT}%`} hint={`Cut-back ${CUTBACK_FACTOR * 100}% every ${CUTBACK_EVERY_WEEKS}th wk`} />
              <Stat label="14-day taper" value={`${TAPER[0] * 100}% / ${TAPER[1] * 100}%`} hint={`${taperW1} km → ${taperW2} km`} />
              <Stat label="Niggle cap (sev 2+)" value={`${NIGGLE_CAP_FACTOR * 100}%`} hint="Next 7 days" />
            </StatStrip>

            <Section title="Coach zone sharing">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-4">
                <div>
                  <div className="font-medium text-fg">Share load zone with club coach</div>
                  <p className="text-xs text-muted">
                    Only your daily zone and ACWR are shared. Your session logs and notes always stay private.
                  </p>
                </div>
                {myZone && (
                  <Button
                    variant={myZone.shared ? 'secondary' : 'primary'}
                    onClick={async () => {
                      await toggleZoneShare(store, myZone, !myZone.shared);
                      await state.reload();
                    }}
                  >
                    {myZone.shared ? 'Sharing enabled (turn off)' : 'Sharing off (enable)'}
                  </Button>
                )}
              </div>
            </Section>
          </>
        )}
      </DataState>
    </div>
  );
}
