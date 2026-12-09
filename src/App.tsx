import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from './components/PublicLayout';
import { LiveScoreboardPage } from './pages/public/LiveScoreboardPage';
import { MatchDetailPage } from './pages/public/MatchDetailPage';
import { MatchesPage } from './pages/public/MatchesPage';
import { TeamsPage } from './pages/public/TeamsPage';

const AdminLayout = lazy(() =>
  import('./components/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminMatchesPage = lazy(() =>
  import('./pages/admin/AdminMatchesPage').then((m) => ({ default: m.AdminMatchesPage }))
);
const AdminTeamsPage = lazy(() =>
  import('./pages/admin/AdminTeamsPage').then((m) => ({ default: m.AdminTeamsPage }))
);
const LiveScorerPage = lazy(() =>
  import('./pages/admin/LiveScorerPage').then((m) => ({ default: m.LiveScorerPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#070D0A] text-xs text-slate-400">
      Loading...
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Public Spectator Website */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LiveScoreboardPage />} />
            <Route path="/matches" element={<MatchesPage />} />
            <Route path="/matches/:id" element={<MatchDetailPage />} />
            <Route path="/teams" element={<TeamsPage />} />
          </Route>

          {/* Admin Auth & Protected Console */}
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminMatchesPage />} />
            <Route path="teams" element={<AdminTeamsPage />} />
            <Route path="score/:id" element={<LiveScorerPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
