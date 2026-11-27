import { useCallback, useMemo, useState } from 'react';

import { useAsync, usePolling } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  DataState,
  LensBar,
  Legend,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  useHotkeys,
} from '@x10/shared/ui';

import { ZONE_LABELS } from '../domain/config';
import { buildTodayItems, buildWeeklySummary, computeLoadSeries } from '../domain/rules';
import { loadSnapshot } from '../domain/store';
import type { Schema } from '../model';
import { BarographCanvas } from '../stage/BarographCanvas';
import type { BarographLens } from '../stage/BarographSvg';

const LENSES: { value: BarographLens; label: string; key: string }[] = [
  { value: 'acwr', label: 'ACWR zone', key: '1' },
  { value: 'balance', label: 'CTL/ATL', key: '2' },
  { value: 'taper', label: 'Taper', key: '3' },
  { value: 'niggles', label: 'Niggles', key: '4' },
  { value: 'countdown', label: 'Countdown', key: '5' },
];

const VIEW_AS_OPTIONS = [
  { value: 'athlete', label: 'Athlete' },
  { value: 'coach', label: 'Coach' },
];

export function HomePage() {
  const { store, me } = useApp<Schema>();
  const now = useMemo(() => new Date().toISOString(), []);

  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<BarographLens>('acwr');
  const [viewAs, setViewAs] = useState<string>('athlete');
  const [focusedDate, setFocusedDate] = useState<string | null>(null);

  const load = useCallback(() => loadSnapshot(store, me.sub), [store, me.sub]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const goals = state.data?.goals ?? [];
  const sessions = state.data?.sessions ?? [];
  const niggles = state.data?.niggles ?? [];
  const zoneShares = state.data?.zoneShares ?? [];

  const activeGoal = goals[0] ?? null;

  const series = useMemo(
    () => computeLoadSeries(sessions, niggles, now, activeGoal?.startsOn),
    [sessions, niggles, now, activeGoal],
  );
  const weeks = useMemo(() => buildWeeklySummary(series), [series]);
  const latest = series[series.length - 1];

  const todayRaw = useMemo(
    () => buildTodayItems(series, niggles, activeGoal, now),
    [series, niggles, activeGoal, now],
  );
  const todayItems = useMemo(
    () =>
      todayRaw.map((t) => ({
        id: t.id,
        title: t.title,
        meta: t.detail,
        severity: t.severity,
      })),
    [todayRaw],
  );

  useHotkeys({
    '1': () => setLens('acwr'),
    '2': () => setLens('balance'),
    '3': () => setLens('taper'),
    '4': () => setLens('niggles'),
    '5': () => setLens('countdown'),
    v: () => setViewAs((v) => (v === 'athlete' ? 'coach' : 'athlete')),
  });

  const legendItems = [
    { label: 'CTL (28d chronic)', color: '#1f6c7a' },
    { label: 'ATL (7d acute)', color: '#c59b43' },
    { label: 'Caution (>1.3)', color: '#d97706' },
    { label: 'Danger (>1.5)', color: '#dc2626' },
  ];

  const metaSummary = latest
    ? latest.acwr !== null
      ? `ACWR ${latest.acwr.toFixed(2)} (${ZONE_LABELS[latest.zone]}) · ATL ${latest.acute.toFixed(1)} · CTL ${latest.chronic.toFixed(1)}`
      : `Building base (${series.length}/21d) · ATL ${latest.acute.toFixed(1)} · CTL ${latest.chronic.toFixed(1)}`
    : 'No sessions logged';

  return (
    <DataState state={state}>
      {() => (
        <StagePage
          label="Brass recording barograph"
          view={view}
          title={viewAs === 'coach' ? 'Club load zones (shared)' : activeGoal?.title ?? 'Cadence Barograph'}
          meta={viewAs === 'coach' ? `${zoneShares.length} shared athletes · session notes private` : metaSummary}
          breadcrumb={[
            { label: 'Cadence Barograph', onClick: () => setFocusedDate(null) },
            { label: viewAs === 'coach' ? 'Coach view' : me.displayName },
          ]}
          topRight={<ViewToggle value={view} onChange={setView} stageLabel="Barograph" glass={view === 'stage'} />}
          lenses={<LensBar lenses={LENSES} value={lens} onChange={(v) => setLens(v as BarographLens)} />}
          legend={<Legend title="Ink & bands" items={legendItems} collapsible />}
          bottomRight={<ViewAsSwitch options={VIEW_AS_OPTIONS} value={viewAs} onChange={setViewAs} />}
          side={
            <TodayPanel
              bare
              items={todayItems}
              onSelect={(item) => {
                const hit = todayRaw.find((t) => t.id === item.id);
                if (hit?.focusDate) setFocusedDate(hit.focusDate);
              }}
            />
          }
          sideCount={todayItems.length}
          stage={
            <div className="relative flex h-full w-full flex-col lg:w-[calc(100%-var(--side-w,0px))]">
              {viewAs === 'coach' ? (
                <div className="mx-auto w-full max-w-4xl p-6" data-testid="coach-zone-board">
                  <TableWrap>
                    <Table>
                      <thead>
                        <Tr>
                          <Th>Athlete</Th>
                          <Th>Load zone</Th>
                          <Th numeric>ACWR</Th>
                          <Th>Updated</Th>
                        </Tr>
                      </thead>
                      <tbody>
                        {zoneShares.map((z) => (
                          <Tr key={z.id}>
                            <Td className="font-medium text-fg">{z.ownerName}</Td>
                            <Td>
                              <Badge
                                tone={
                                  z.zone === 'danger'
                                    ? 'bad'
                                    : z.zone === 'caution'
                                      ? 'warn'
                                      : z.zone === 'sweet'
                                        ? 'ok'
                                        : 'neutral'
                                }
                              >
                                {ZONE_LABELS[z.zone]}
                              </Badge>
                            </Td>
                            <Td numeric>{z.acwr !== null ? z.acwr.toFixed(2) : 'Building base'}</Td>
                            <Td className="font-mono text-xs">{z.on.slice(0, 10)}</Td>
                          </Tr>
                        ))}
                      </tbody>
                    </Table>
                  </TableWrap>
                </div>
              ) : (
                <div className="flex-1 min-h-[380px]">
                  <BarographCanvas
                    series={series}
                    goal={activeGoal}
                    lens={lens}
                    focusedDate={focusedDate}
                    onSelectDate={setFocusedDate}
                  />
                </div>
              )}
            </div>
          }
          list={
            <div className="mx-auto max-w-5xl p-4 sm:p-6">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Week</Th>
                      <Th>Dates</Th>
                      <Th numeric>Load (AU)</Th>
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
                        <Td numeric>{w.totalLoad}</Td>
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
            </div>
          }
        />
      )}
    </DataState>
  );
}
