import { PlusCircle, ShieldAlert } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import { useAsync, usePolling } from '@x10/shared/lib';
import { useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Select,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { SPORT_LABELS } from '../domain/config';
import { sessionLoad } from '../domain/rules';
import { loadSnapshot, logNiggle, logSession, resolveNiggle } from '../domain/store';
import type { Schema, Sport } from '../model';

export function LogPage() {
  const { store, me } = useApp<Schema>();
  const now = useMemo(() => new Date().toISOString(), []);

  const load = useCallback(() => loadSnapshot(store, me.sub), [store, me.sub]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const goals = state.data?.goals ?? [];
  const sessions = state.data?.sessions ?? [];
  const niggles = state.data?.niggles ?? [];
  const activeGoal = goals[0] ?? null;

  const [sport, setSport] = useState<Sport>('run');
  const [minutes, setMinutes] = useState('45');
  const [rpe, setRpe] = useState('6');
  const [distanceKm, setDistanceKm] = useState('8');
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [area, setArea] = useState('');
  const [severity, setSeverity] = useState('2');
  const [niggleErr, setNiggleErr] = useState<string | null>(null);

  const handleLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGoal) return;
    setErr(null);
    setSaving(true);
    try {
      await logSession(store, { sub: me.sub, displayName: me.displayName }, {
        goalId: activeGoal.id,
        on: now,
        sport,
        minutes: Number(minutes),
        rpe: Number(rpe),
        distanceKm: distanceKm ? Number(distanceKm) : null,
        note: note || null,
      });
      setNote('');
      await state.reload();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not log session.');
    } finally {
      setSaving(false);
    }
  };

  const handleNiggle = async (e: React.FormEvent) => {
    e.preventDefault();
    setNiggleErr(null);
    try {
      await logNiggle(store, me.sub, { on: now, area, severity: Number(severity) });
      setArea('');
      await state.reload();
    } catch (e2) {
      setNiggleErr(e2 instanceof Error ? e2.message : 'Could not log niggle.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <PageHeader title="Log" />

      <DataState state={state}>
        {() => (
          <>
            <Section title="Log a session">
              <form onSubmit={handleLog} className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-5">
                {err && (
                  <div className="sm:col-span-5">
                    <InlineError error={err} />
                  </div>
                )}
                <Field label="Sport" htmlFor="log-sport">
                  <Select id="log-sport" value={sport} onChange={(e) => setSport(e.target.value as Sport)}>
                    <option value="run">Run</option>
                    <option value="ride">Ride</option>
                    <option value="swim">Swim</option>
                    <option value="strength">Strength</option>
                    <option value="walk">Walk</option>
                  </Select>
                </Field>
                <Field label="Minutes" htmlFor="log-min">
                  <Input id="log-min" type="number" min="5" max="600" value={minutes} onChange={(e) => setMinutes(e.target.value)} required />
                </Field>
                <Field label="Effort (RPE 1–10)" htmlFor="log-rpe">
                  <Input id="log-rpe" type="number" min="1" max="10" value={rpe} onChange={(e) => setRpe(e.target.value)} required />
                </Field>
                <Field label="Distance (km)" htmlFor="log-km">
                  <Input id="log-km" type="number" min="0" step="0.1" value={distanceKm} onChange={(e) => setDistanceKm(e.target.value)} />
                </Field>
                <Field label="Private note" htmlFor="log-note">
                  <Input id="log-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Never shared with coach" />
                </Field>
                <div className="sm:col-span-5 flex items-center justify-between">
                  <span className="font-mono text-xs text-muted">
                    Session load: {Number(minutes || 0) * Number(rpe || 0)} AU
                  </span>
                  <Button type="submit" disabled={saving || !activeGoal}>
                    <PlusCircle className="mr-1.5 h-4 w-4" />
                    Log session
                  </Button>
                </div>
              </form>
            </Section>

            <Section title="Niggles (severity 2+ caps load at 60% for 7 days)">
              <form onSubmit={handleNiggle} className="mb-3 grid grid-cols-1 gap-3 rounded-xl border border-border bg-surface p-4 sm:grid-cols-3">
                {niggleErr && (
                  <div className="sm:col-span-3">
                    <InlineError error={niggleErr} />
                  </div>
                )}
                <Field label="Area" htmlFor="nig-area">
                  <Input id="nig-area" value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. Left Achilles" required />
                </Field>
                <Field label="Severity (1–3)" htmlFor="nig-sev">
                  <Select id="nig-sev" value={severity} onChange={(e) => setSeverity(e.target.value)}>
                    <option value="1">1 — Mild tightness</option>
                    <option value="2">2 — Moderate (60% load cap)</option>
                    <option value="3">3 — Sharp (60% load cap)</option>
                  </Select>
                </Field>
                <div className="flex items-end">
                  <Button type="submit" variant="secondary">
                    <ShieldAlert className="mr-1.5 h-4 w-4" />
                    Record niggle
                  </Button>
                </div>
              </form>

              {niggles.length > 0 && (
                <div className="space-y-2">
                  {[...niggles].reverse().map((n) => (
                    <div key={n.id} className="flex items-center justify-between rounded-lg border border-border bg-surface px-4 py-2.5">
                      <div>
                        <span className="font-medium text-fg">{n.area}</span>
                        <Badge tone={n.resolvedOn ? 'ok' : n.severity >= 2 ? 'bad' : 'warn'} className="ml-2">
                          {n.resolvedOn ? 'Resolved' : `Severity ${n.severity}`}
                        </Badge>
                        <span className="ml-2 font-mono text-xs text-muted">{n.on.slice(0, 10)}</span>
                      </div>
                      {!n.resolvedOn && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={async () => {
                            await resolveNiggle(store, n.id, now);
                            await state.reload();
                          }}
                        >
                          Mark resolved
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Section>

            <Section title="Recent sessions">
              <TableWrap>
                <Table>
                  <thead>
                    <Tr>
                      <Th>Date</Th>
                      <Th>Sport</Th>
                      <Th numeric>Minutes</Th>
                      <Th numeric>RPE</Th>
                      <Th numeric>Load (AU)</Th>
                      <Th numeric>Distance</Th>
                    </Tr>
                  </thead>
                  <tbody>
                    {[...sessions].reverse().slice(0, 14).map((s) => (
                      <Tr key={s.id}>
                        <Td className="font-mono text-xs">{s.on.slice(0, 10)}</Td>
                        <Td>{SPORT_LABELS[s.sport]}</Td>
                        <Td numeric>{s.minutes}m</Td>
                        <Td numeric>{s.rpe}</Td>
                        <Td numeric>{sessionLoad(s)}</Td>
                        <Td numeric>{s.distanceKm !== null ? `${s.distanceKm} km` : '—'}</Td>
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
