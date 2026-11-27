import { Activity, CalendarDays, Flag, Info, PlusCircle, ShieldAlert } from 'lucide-react';

import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const icons = {
  '/': <Activity className="h-4 w-4" />,
  '/log': <PlusCircle className="h-4 w-4" />,
  '/tide-table': <CalendarDays className="h-4 w-4" />,
  '/breakwater': <ShieldAlert className="h-4 w-4" />,
  '/race-card': <Flag className="h-4 w-4" />,
  '/about': <Info className="h-4 w-4" />,
} as const;

const nav = config.nav.map((item) => ({
  ...item,
  icon: icons[item.to as keyof typeof icons],
}));

mountApp({ ...config, nav }, <App />);
