import { useMemo } from 'react';

import { useThemeColors } from '@x10/shared/ui';

import { ACWR_DANGER, ACWR_SWEET_MAX, ZONE_LABELS } from '../domain/config';
import type { DailyLoadPoint } from '../domain/rules';
import type { Goal } from '../model';

export type BarographLens = 'acwr' | 'balance' | 'taper' | 'niggles' | 'countdown';

interface BarographProps {
  series: DailyLoadPoint[];
  goal: Goal | null;
  lens: BarographLens;
  focusedDate: string | null;
  onSelectDate?: (date: string) => void;
}

export function BarographSvg({ series, goal, lens, focusedDate, onSelectDate }: BarographProps) {
  useThemeColors();
  const isDark =
    typeof document !== 'undefined' &&
    (document.documentElement.classList.contains('dark') ||
      document.documentElement.dataset.theme === 'dark' ||
      (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches));

  // Show last 84 days (12 weeks) on the unrolled drum chart
  const windowData = useMemo(() => series.slice(-84), [series]);
  const latest = windowData[windowData.length - 1];

  const maxLoad = useMemo(() => {
    const m = windowData.reduce((acc, d) => Math.max(acc, d.acute, d.chronic * 1.65), 100);
    return Math.ceil(m / 50) * 50;
  }, [windowData]);

  const W = 960;
  const H = 430;
  const padL = 78;
  const padR = 72;
  const padT = 56;
  const padB = 96;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  const xOf = (idx: number) =>
    windowData.length <= 1 ? padL + chartW / 2 : padL + (idx / (windowData.length - 1)) * chartW;
  const yOf = (val: number) => padT + chartH - Math.min(1, Math.max(0, val / maxLoad)) * chartH;

  const ctlPath = useMemo(() => {
    return windowData.map((d, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(d.chronic).toFixed(1)}`).join(' ');
  }, [windowData, maxLoad]);

  const atlPath = useMemo(() => {
    return windowData.map((d, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(d.acute).toFixed(1)}`).join(' ');
  }, [windowData, maxLoad]);

  const cautionBandPath = useMemo(() => {
    if (windowData.length < 2) return '';
    const top = windowData.map((d, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${yOf(d.chronic * ACWR_DANGER).toFixed(1)}`).join(' ');
    const bot = [...windowData]
      .reverse()
      .map((d, idx) => {
        const i = windowData.length - 1 - idx;
        return `L${xOf(i).toFixed(1)},${yOf(d.chronic * ACWR_SWEET_MAX).toFixed(1)}`;
      })
      .join(' ');
    return `${top} ${bot} Z`;
  }, [windowData, maxLoad]);

  const dangerBandPath = useMemo(() => {
    if (windowData.length < 2) return '';
    const top = windowData.map((_d, i) => `${i === 0 ? 'M' : 'L'}${xOf(i).toFixed(1)},${padT}`).join(' ');
    const bot = [...windowData]
      .reverse()
      .map((d, idx) => {
        const i = windowData.length - 1 - idx;
        return `L${xOf(i).toFixed(1)},${yOf(d.chronic * ACWR_DANGER).toFixed(1)}`;
      })
      .join(' ');
    return `${top} ${bot} Z`;
  }, [windowData, maxLoad]);

  const bg = isDark ? '#11181c' : '#e6eef0';
  const paper = isDark ? '#1a2328' : '#faf6ec';
  const paperRule = isDark ? 'rgba(180, 204, 212, 0.12)' : 'rgba(42, 74, 86, 0.12)';
  const brass = '#c59b43';
  const mahogany = isDark ? '#3a2218' : '#5a3422';
  const inkCtl = isDark ? '#5fb3c2' : '#1f6c7a';
  const inkAtl = isDark ? '#f2d388' : '#8c5319';
  const textMain = isDark ? '#edf4f6' : '#1b2b30';
  const textMuted = isDark ? '#98aeb5' : '#4f656c';

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden select-none"
      style={{ background: bg }}
      data-testid="barograph-stage"
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-full max-h-[540px] w-full max-w-[1120px]"
        role="img"
        aria-label={`Brass recording barograph: acute ${latest ? Math.round(latest.acute) : 0}, chronic ${latest ? Math.round(latest.chronic) : 0}, zone ${latest ? ZONE_LABELS[latest.zone] : 'Building base'}`}
      >
        {/* Mahogany plinth */}
        <rect x="34" y={H - 54} width={W - 68} height="34" rx="6" fill={mahogany} stroke={brass} strokeWidth="2" />
        {/* Brass nameplate on plinth */}
        <rect x={W / 2 - 170} y={H - 46} width="340" height="20" rx="3" fill={isDark ? '#251c14' : '#f4ebd4'} stroke={brass} strokeWidth="1.2" />
        <text x={W / 2} y={H - 32} textAnchor="middle" fill={isDark ? '#f0d89a' : '#4a3514'} fontSize="10.5" fontFamily="monospace" fontWeight="600">
          {goal ? goal.title.toUpperCase() : 'CADENCE BAROGRAPH'} ·{' '}
          {latest ? (latest.acwr !== null ? `ACWR ${latest.acwr.toFixed(2)}` : 'BUILDING BASE') : 'NO DATA'}
        </text>

        {/* Glass case frame */}
        <rect
          x="52"
          y="26"
          width={W - 104}
          height={H - 80}
          rx="8"
          fill={paper}
          stroke={brass}
          strokeWidth="2.5"
        />

        {/* Weekly vertical ruling lines */}
        {windowData.map((d, i) => {
          if (i % 7 !== 0) return null;
          const x = xOf(i);
          return (
            <g key={d.date}>
              <line x1={x} y1={padT} x2={x} y2={padT + chartH} stroke={paperRule} strokeWidth="1" />
              <text x={x} y={padT + chartH + 16} textAnchor="middle" fill={textMuted} fontSize="9.5" fontFamily="monospace">
                {d.date.slice(5)}
              </text>
            </g>
          );
        })}

        {/* Horizontal load grid */}
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = padT + chartH * (1 - f);
          return (
            <g key={f}>
              <line x1={padL} y1={y} x2={padL + chartW} y2={y} stroke={paperRule} strokeWidth="1" />
              <text x={padL - 8} y={y + 3} textAnchor="end" fill={textMuted} fontSize="9.5" fontFamily="monospace">
                {Math.round(maxLoad * f)}
              </text>
            </g>
          );
        })}

        {/* Caution (1.3-1.5) and Danger (>1.5) bands */}
        {(lens === 'acwr' || lens === 'balance') && cautionBandPath && (
          <path d={cautionBandPath} fill="#d97706" opacity={isDark ? 0.16 : 0.13} />
        )}
        {(lens === 'acwr' || lens === 'balance') && dangerBandPath && (
          <path d={dangerBandPath} fill="#dc2626" opacity={isDark ? 0.16 : 0.12} />
        )}

        {/* CTL broad steady ink ribbon */}
        {ctlPath && <path d={ctlPath} fill="none" stroke={inkCtl} strokeWidth="5.5" strokeLinecap="round" opacity="0.82" />}

        {/* ATL counterweighted nib trace */}
        {atlPath && <path d={atlPath} fill="none" stroke={inkAtl} strokeWidth="2.4" strokeLinecap="round" />}

        {/* Niggle brass pinpricks */}
        {windowData.map((d, i) => {
          if (d.niggles.length === 0) return null;
          const x = xOf(i);
          const y = yOf(d.acute);
          const maxSev = Math.max(...d.niggles.map((n) => n.severity));
          return (
            <g
              key={`nig-${d.date}`}
              transform={`translate(${x}, ${y})`}
              style={{ cursor: 'pointer' }}
              onClick={() => onSelectDate?.(d.date)}
            >
              <circle r={maxSev >= 2 ? 7 : 5} fill={brass} stroke="#7c2d12" strokeWidth="1.8" />
              <circle r="2" fill="#fff7ed" />
            </g>
          );
        })}

        {/* Focused date cursor */}
        {focusedDate &&
          windowData.map((d, i) => {
            if (d.date !== focusedDate) return null;
            const x = xOf(i);
            return <line key="focus" x1={x} y1={padT} x2={x} y2={padT + chartH} stroke={brass} strokeWidth="1.5" strokeDasharray="4 3" />;
          })}

        {/* Counterweighted brass nib arm on the right */}
        {latest && (
          <g>
            <line
              x1={W - 42}
              y1={padT + chartH * 0.45}
              x2={xOf(windowData.length - 1)}
              y2={yOf(latest.acute)}
              stroke={brass}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx={W - 42} cy={padT + chartH * 0.45} r="6.5" fill={brass} stroke={mahogany} strokeWidth="2" />
            <circle cx={xOf(windowData.length - 1)} cy={yOf(latest.acute)} r="4" fill={inkAtl} stroke={brass} strokeWidth="1.5" />
          </g>
        )}

        {/* Top readout strip inside glass case */}
        <text x={padL} y="44" fill={textMain} fontSize="11.5" fontFamily="monospace" fontWeight="600">
          CTL {latest ? latest.chronic.toFixed(1) : '0.0'} · ATL {latest ? latest.acute.toFixed(1) : '0.0'} · FORM{' '}
          {latest ? `${latest.form >= 0 ? '+' : ''}${latest.form.toFixed(1)}` : '0.0'}
        </text>
        <text x={padL + chartW} y="44" textAnchor="end" fill={textMuted} fontSize="10.5" fontFamily="monospace">
          {latest ? ZONE_LABELS[latest.zone].toUpperCase() : 'BUILDING BASE'}
        </text>
      </svg>
    </div>
  );
}
