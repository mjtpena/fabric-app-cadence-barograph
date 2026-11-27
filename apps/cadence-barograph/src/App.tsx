import { Navigate, Route, Routes } from 'react-router-dom';

import { AppShell } from '@x10/shared/runtime';

import { AboutPage } from './pages/AboutPage';
import { BreakwaterPage } from './pages/BreakwaterPage';
import { HomePage } from './pages/HomePage';
import { LogPage } from './pages/LogPage';
import { RaceCardPage } from './pages/RaceCardPage';
import { TideTablePage } from './pages/TideTablePage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<AppShell immersive><HomePage /></AppShell>} />
      <Route path="/log" element={<AppShell><LogPage /></AppShell>} />
      <Route path="/tide-table" element={<AppShell><TideTablePage /></AppShell>} />
      <Route path="/breakwater" element={<AppShell><BreakwaterPage /></AppShell>} />
      <Route path="/race-card" element={<AppShell><RaceCardPage /></AppShell>} />
      <Route path="/about" element={<AppShell><AboutPage /></AppShell>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
