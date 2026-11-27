/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'demo-coach', name: 'Alex Rivera', email: 'alex@example.com', isAdmin: true, role: 'Club coach' },
  { sub: 'demo-spike', name: 'Sam Taylor', email: 'sam@example.com', isAdmin: false, role: 'Athlete (spike)' },
  { sub: 'demo-base', name: 'Jordan Lee', email: 'jordan@example.com', isAdmin: false, role: 'Athlete (15d base)' },
  { sub: 'demo-niggle', name: 'Casey Morgan', email: 'casey@example.com', isAdmin: false, role: 'Athlete (niggle)' },
];

export const config: AppConfig<Schema> = {
  appId: 'cadence-barograph',
  title: 'Cadence Barograph',
  tagline: 'Brass recording barograph for training load & race taper',
  accent: 'sea',
  logoPaths: [
    'M3 17h18M4 17V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9',
    'M6 13c2-3 4-3 6 0s4-4 6-2',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Barograph', end: true },
    { to: '/log', label: 'Log' },
    { to: '/tide-table', label: 'Tide table' },
    { to: '/breakwater', label: 'Breakwater' },
    { to: '/race-card', label: 'Race card' },
    { to: '/about', label: 'About' },
  ],
};
