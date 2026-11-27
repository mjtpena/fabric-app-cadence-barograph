import { useCallback, useMemo } from 'react';

import { useAsync } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Callout,
  DataState,
  PageHeader,
  Section,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { ZONE_LABELS } from '../domain/config';
import {
  allowedLoadToday,
  buildWeeklySummary,
  computeLoadSeries,
  hasActiveSevereNiggle,
  nextWeekDistanceCap,
} from '../domain/rules';
import { loadSnapshot } from '../domain/store';
import type { Schema } from '../model';

export function TideTablePage() {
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
  const severeNiggle = useMemo(() => hasActiveSevereNiggle(niggles, now), [niggles, now]);

  const dailyCap = latest ? allowedLoadToday(latest.acute, latest.chronic, severeNiggle) : 0;
  const lastWeekKm = weeks[weeks.length - 1]?.totalKm ?? 0;
  const nextCapKm = nextWeekDistanceCap(lastWeekKm, weeks.length + 1);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <PageHeader title="Tide table" />

      <DataState state={state}>
        {() => (
          <>
            <StatStrip>
              <Stat label="Allowed load today" value={`${dailyCap} AU`} hint="Keeps ACWR ≤ 1.30" />
              <Stat label="Next week distance cap" value={`${nextCapKm} km`} hint="Max +10% (75% every 4th wk)" />
              <Stat label="Current Acute (ATL)" value={latest ? latest.acute.toFixed(1) : '0.0'} />
              <Stat label="Current Chronic (CTL)" value={latest ? latest.chronic.toFixed(1) : '0.0'} />
            </StatStrip>

            {severeNiggle && (
              <Callout tone="warn" title="60% niggle load cap active">
                An active severity-2+ niggle is capping your allowed daily load at 60% for 7 days.
              </Callout>
            )}

            <Section title="Weekly load & acute/chronic progression">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Week</Th>
                      <Th>Window</Th>
                      <Th numeric>Total load</Th>
                      <Th numeric>Distance</Th>
                      <Th numeric>End Acute</Th>
                      <Th numeric>End Chronic</Th>
                      <Th numeric>ACWR</Th>
                      <Th>Zone</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {[...weeks].reverse().map((w) => (
                      <Tr key={w.weekIndex}>
                        <Td numeric>W{w.weekIndex}</Td>
                        <Td className="font-mono text-xs">
                          {w.startDate.slice(5)} → {w.endDate.slice(5)}
                        </Td>
                        <Td numeric>{w.totalLoad} AU</Td>
                        <Td numeric>{w.totalKm} km</Td>
                        <Td numeric>{w.endAcute.toFixed(1)}</Td>
                        <Td numeric>{w.endChronic.toFixed(1)}</Td>
                        <Td numeric>{w.endAcwr !== null ? w.endAcwr.toFixed(2) : 'Building base'}</Td>
                        <Td>
                          <Badge
                            tone={
                              w.endZone === 'danger'
                                ? 'bad'
                                : w.endZone === 'caution'
                                  ? 'warn'
                                  : w.endZone === 'sweet'
                                    ? 'ok'
                                    : 'neutral'
                            }
                          >
                            {ZONE_LABELS[w.endZone]}
                          </Badge>
                        </Td>
                      </Tr>
                    ))}
                  </tbody>
                </Table>
              </TableWrap>
            </Section>
          </>
        )}
      </DataState>
    </div>
  );
}
