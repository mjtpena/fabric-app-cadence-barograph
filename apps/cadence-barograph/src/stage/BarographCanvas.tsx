import { useEffect, useMemo, useRef } from 'react';

import { useReducedMotion, useThemeColors } from '@x10/shared/ui';

import { ACWR_DANGER, ACWR_SWEET_MAX, ZONE_LABELS } from '../domain/config';
import type { DailyLoadPoint } from '../domain/rules';
import type { Goal } from '../model';
import { BarographSvg, type BarographLens } from './BarographSvg';

interface BarographCanvasProps {
  series: DailyLoadPoint[];
  goal: Goal | null;
  lens: BarographLens;
  focusedDate: string | null;
  onSelectDate?: (date: string) => void;
}

export function BarographCanvas({ series, goal, lens, focusedDate, onSelectDate }: BarographCanvasProps) {
  const reducedMotion = useReducedMotion();
  useThemeColors();

  const forceSvg =
    typeof window !== 'undefined' &&
    (new URLSearchParams(window.location.search).has('nowebgl') || reducedMotion);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const windowData = useMemo(() => series.slice(-84), [series]);

  const isDark =
    typeof document !== 'undefined' &&
    (document.documentElement.classList.contains('dark') ||
      document.documentElement.dataset.theme === 'dark' ||
      (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches));

  useEffect(() => {
    if (forceSvg) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let phase = 0;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const W = Math.max(320, Math.round(rect.width));
      const H = Math.max(280, Math.round(rect.height));
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const bg = isDark ? '#11181c' : '#e6eef0';
      const paper = isDark ? '#1a2328' : '#faf6ec';
      const rule = isDark ? 'rgba(180, 204, 212, 0.12)' : 'rgba(42, 74, 86, 0.12)';
      const brass = '#c59b43';
      const mahogany = isDark ? '#3a2218' : '#5a3422';
      const inkCtl = isDark ? '#5fb3c2' : '#1f6c7a';
      const inkAtl = isDark ? '#f2d388' : '#8c5319';
      const textMain = isDark ? '#edf4f6' : '#1b2b30';
      const textMuted = isDark ? '#98aeb5' : '#4f656c';

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const padL = Math.max(54, W * 0.08);
      const padR = Math.max(54, W * 0.08);
      const padT = 56;
      const padB = 88;
      const chartW = W - padL - padR;
      const chartH = Math.max(120, H - padT - padB);

      // Mahogany plinth
      ctx.fillStyle = mahogany;
      ctx.strokeStyle = brass;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(padL - 22, H - 52, chartW + 44, 34, 6);
      ctx.fill();
      ctx.stroke();

      // Glass case & parchment drum
      ctx.fillStyle = paper;
      ctx.strokeStyle = brass;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(padL - 10, 24, chartW + 20, H - 78, 8);
      ctx.fill();
      ctx.stroke();

      // Subtle cylindrical drum shading
      const drumGrad = ctx.createLinearGradient(0, padT, 0, padT + chartH);
      drumGrad.addColorStop(0, isDark ? 'rgba(0,0,0,0.22)' : 'rgba(40,30,10,0.06)');
      drumGrad.addColorStop(0.5, 'rgba(255,255,255,0)');
      drumGrad.addColorStop(1, isDark ? 'rgba(0,0,0,0.28)' : 'rgba(40,30,10,0.08)');
      ctx.fillStyle = drumGrad;
      ctx.fillRect(padL - 8, padT, chartW + 16, chartH);

      const maxLoad = Math.ceil(
        windowData.reduce((acc, d) => Math.max(acc, d.acute, d.chronic * 1.65), 100) / 50,
      ) * 50;
      const xOf = (i: number) =>
        windowData.length <= 1 ? padL + chartW / 2 : padL + (i / (windowData.length - 1)) * chartW;
      const yOf = (v: number) => padT + chartH - Math.min(1, Math.max(0, v / maxLoad)) * chartH;

      // Weekly grid lines
      ctx.strokeStyle = rule;
      ctx.lineWidth = 1;
      ctx.fillStyle = textMuted;
      ctx.font = '10px monospace';
      windowData.forEach((d, i) => {
        if (i % 7 !== 0) return;
        const x = xOf(i);
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, padT + chartH);
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillText(d.date.slice(5), x, padT + chartH + 15);
      });

      // Caution & Danger bands
      if ((lens === 'acwr' || lens === 'balance') && windowData.length > 1) {
        ctx.fillStyle = isDark ? 'rgba(217, 119, 6, 0.16)' : 'rgba(217, 119, 6, 0.13)';
        ctx.beginPath();
        windowData.forEach((d, i) => {
          const x = xOf(i);
          const y = yOf(d.chronic * ACWR_DANGER);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        for (let i = windowData.length - 1; i >= 0; i--) {
          ctx.lineTo(xOf(i), yOf(windowData[i].chronic * ACWR_SWEET_MAX));
        }
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = isDark ? 'rgba(220, 38, 38, 0.16)' : 'rgba(220, 38, 38, 0.12)';
        ctx.beginPath();
        ctx.moveTo(xOf(0), padT);
        ctx.lineTo(xOf(windowData.length - 1), padT);
        for (let i = windowData.length - 1; i >= 0; i--) {
          ctx.lineTo(xOf(i), yOf(windowData[i].chronic * ACWR_DANGER));
        }
        ctx.closePath();
        ctx.fill();
      }

      // CTL broad ink ribbon
      if (windowData.length > 1) {
        ctx.strokeStyle = inkCtl;
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        windowData.forEach((d, i) => {
          const x = xOf(i);
          const y = yOf(d.chronic);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();

        // ATL nib trace
        ctx.strokeStyle = inkAtl;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        windowData.forEach((d, i) => {
          const x = xOf(i);
          const y = yOf(d.acute);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
      }

      // Niggle brass pinpricks
      windowData.forEach((d, i) => {
        if (d.niggles.length === 0) return;
        const x = xOf(i);
        const y = yOf(d.acute);
        ctx.fillStyle = brass;
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });

      // Counterweighted brass nib arm
      const latest = windowData[windowData.length - 1];
      if (latest) {
        const nibX = xOf(windowData.length - 1);
        const nibY = yOf(latest.acute) + Math.sin(phase) * 1.2;
        const pivotX = W - Math.max(24, padR * 0.45);
        const pivotY = padT + chartH * 0.45;
        ctx.strokeStyle = brass;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(nibX, nibY);
        ctx.stroke();

        ctx.fillStyle = brass;
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, 6, 0, Math.PI * 2);
        ctx.fill();

        // Top readout
        ctx.fillStyle = textMain;
        ctx.font = '600 11.5px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(
          `CTL ${latest.chronic.toFixed(1)} · ATL ${latest.acute.toFixed(1)} · FORM ${latest.form >= 0 ? '+' : ''}${latest.form.toFixed(1)}`,
          padL,
          44,
        );
        ctx.fillStyle = textMuted;
        ctx.textAlign = 'right';
        ctx.fillText(ZONE_LABELS[latest.zone].toUpperCase(), padL + chartW, 44);

        // Plinth brass plate text
        ctx.fillStyle = isDark ? '#f0d89a' : '#faf6ec';
        ctx.font = '600 11px monospace';
        ctx.textAlign = 'center';
        const acwrText = latest.acwr !== null ? `ACWR ${latest.acwr.toFixed(2)}` : 'BUILDING BASE';
        ctx.fillText(`${(goal?.title ?? 'CADENCE BAROGRAPH').toUpperCase()} · ${acwrText}`, W / 2, H - 31);
      }

      ctx.restore();
    };

    const tick = () => {
      if (!document.hidden) {
        phase += 0.06;
        draw();
      }
      raf = requestAnimationFrame(tick);
    };
    draw();
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [forceSvg, windowData, goal, lens, focusedDate, isDark]);

  if (forceSvg) {
    return (
      <BarographSvg
        series={series}
        goal={goal}
        lens={lens}
        focusedDate={focusedDate}
        onSelectDate={onSelectDate}
      />
    );
  }

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
      data-testid="barograph-stage"
    >
      <canvas ref={canvasRef} className="h-full max-h-[540px] w-full max-w-[1120px]" aria-label="Brass recording barograph canvas" />
    </div>
  );
}
