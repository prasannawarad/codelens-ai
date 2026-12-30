import { BrowserRouter, Routes, Route, Navigate, Link, NavLink, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/Toaster';
import ErrorBoundary from './components/ErrorBoundary';
import Brand from './components/Brand';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ProjectView from './pages/ProjectView';
import AuditReport from './pages/AuditReport';
import DebtTimeline from './pages/DebtTimeline';
import Settings from './pages/Settings';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true, icon: 'M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10' },
  {
    to: '/settings',
    label: 'Settings',
    end: false,
    icon: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12a7 7 0 00-.1-1l2-1.6-2-3.4-2.4 1a7 7 0 00-1.7-1L14.4 3h-4l-.4 3a7 7 0 00-1.7 1l-2.4-1-2 3.4 2 1.6a7 7 0 000 2l-2 1.6 2 3.4 2.4-1a7 7 0 001.7 1l.4 3h4l.4-3a7 7 0 001.7-1l2.4 1 2-3.4-2-1.6c.1-.3.1-.7.1-1z',
  },
];

const SIGN_OUT_ICON = 'M9 4H5v16h4M16 8l4 4-4 4M20 12H9';
const TAB_CLASS =
  'flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors';

function TabIcon({ d }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Shell({ children }) {
  const { user, logout } = useAuth();
  const navClass = ({ isActive }) =>
    `relative px-3 py-[19px] text-sm transition-colors ${
      isActive
        ? 'text-snow after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-volt-400'
        : 'text-fog hover:text-mist'
    }`;
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-edge bg-ink-950/80 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto safe-x flex h-[57px] max-w-7xl items-center gap-4 md:gap-7">
          <Link to="/" className="shrink-0">
            <Brand />
          </Link>
          <nav className="hidden items-center self-stretch md:flex">
            {NAV_ITEMS.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end} className={navClass}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden items-center gap-2 rounded-full border border-edge px-3 py-1 font-mono text-xs text-fog md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-volt-400" />
              {user?.name}
            </span>
            <button onClick={logout} className="btn-ghost btn-sm hidden md:inline-flex">
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="safe-x mx-auto max-w-7xl py-6 pb-[calc(7rem+env(safe-area-inset-bottom))] md:py-8 md:pb-[calc(2rem+env(safe-area-inset-bottom))]">{children}</main>
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-edge bg-ink-950/90 pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] backdrop-blur-md md:hidden"
      >
        {NAV_ITEMS.map(({ to, label, end, icon: d }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `${TAB_CLASS} ${isActive ? 'text-volt-400' : 'text-fog'}`}
          >
            <TabIcon d={d} />
            {label}
          </NavLink>
        ))}
        <button type="button" onClick={logout} className={`${TAB_CLASS} text-fog`}>
          <TabIcon d={SIGN_OUT_ICON} />
          Sign out
        </button>
      </nav>
    </div>
  );
}

function RequireAuth({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return (
    <Shell>
      <ErrorBoundary key={location.pathname}>{children}</ErrorBoundary>
    </Shell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<RequireAuth><Dashboard /></RequireAuth>} />
          <Route path="/projects/:id" element={<RequireAuth><ProjectView /></RequireAuth>} />
          <Route path="/projects/:id/timeline" element={<RequireAuth><DebtTimeline /></RequireAuth>} />
          <Route path="/audits/:auditId" element={<RequireAuth><AuditReport /></RequireAuth>} />
          <Route path="/settings" element={<RequireAuth><Settings /></RequireAuth>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
