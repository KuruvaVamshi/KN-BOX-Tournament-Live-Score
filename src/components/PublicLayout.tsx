import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  CalendarDays,
  Lock,
  Palette,
  QrCode,
  Radio,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';
import { CricketBadgeIcon } from './CricketArt';
import { QRCodeModal } from './QRCodeModal';

type TurfTheme = 'floodlight' | 'neon' | 'sunset';

const THEMES: { id: TurfTheme; label: string; dot: string }[] = [
  { id: 'floodlight', label: 'Turf', dot: 'bg-emerald-400' },
  { id: 'neon', label: 'Neon', dot: 'bg-cyan-400' },
  { id: 'sunset', label: 'Gold', dot: 'bg-amber-400' },
];

const THEME_KEY = 'kn_box_turf_theme';

export function PublicLayout() {
  const [qrOpen, setQrOpen] = useState(false);
  const [theme, setTheme] = useState<TurfTheme>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'neon' || saved === 'sunset' ? saved : 'floodlight';
  });

  useEffect(() => {
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const cycleTheme = () => {
    const idx = THEMES.findIndex((t) => t.id === theme);
    setTheme(THEMES[(idx + 1) % THEMES.length].id);
  };

  const activeThemeMeta = THEMES.find((t) => t.id === theme) ?? THEMES[0];

  return (
    <div
      data-turf-theme={theme}
      style={{ backgroundColor: 'var(--turf-bg)' }}
      className="relative min-h-screen text-[#F4FAF6] pb-20 md:pb-8 overflow-x-hidden transition-colors duration-300"
    >
      {/* Box Cricket Stadium Backdrop: Diamond Cage Netting + Mowed Turf Stripes + Floodlight Beams */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-turf-stripes opacity-90"
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 bg-box-net"
      />
      <div
        aria-hidden
        style={{
          background:
            'radial-gradient(ellipse 65% 45% at 15% 0%, var(--turf-beam-1), transparent 70%), radial-gradient(ellipse 65% 45% at 85% 0%, var(--turf-beam-2), transparent 70%)',
        }}
        className="pointer-events-none fixed inset-x-0 top-0 h-96"
      />

      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070D0A]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-2.5">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/35 bg-gradient-to-br from-emerald-500/25 via-emerald-900/50 to-amber-500/20 shadow-lg">
              <CricketBadgeIcon className="h-7 w-7" />
            </div>
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-extrabold tracking-tight text-white sm:text-base">
                KN Box Cricket
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400">
                Box Turf Live
              </div>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            <NavItem to="/" label="Live" icon={<Radio className="h-4 w-4" />} end />
            <NavItem
              to="/matches"
              label="Matches"
              icon={<CalendarDays className="h-4 w-4" />}
            />
            <NavItem to="/teams" label="Teams" icon={<Users className="h-4 w-4" />} />
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={cycleTheme}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 tap-feedback hover:bg-white/10"
              title="Switch Stadium Theme"
            >
              <span className={`h-2.5 w-2.5 rounded-full ${activeThemeMeta.dot}`} />
              <Palette className="h-3.5 w-3.5 text-slate-300 hidden sm:inline" />
              <span className="text-[11px]">{activeThemeMeta.label}</span>
            </button>

            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 tap-feedback hover:bg-white/10"
              title="Show QR code for spectators"
            >
              <QrCode className="h-4 w-4 text-emerald-400" />
              <span className="hidden sm:inline">QR</span>
            </button>

            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 tap-feedback hover:bg-emerald-500/25"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Admin</span>
            </Link>
          </div>
        </div>

        {!isSupabaseConfigured && (
          <div className="border-t border-amber-500/20 bg-amber-500/10 px-4 py-1.5 text-center text-[11px] text-amber-200">
            <span className="inline-flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
              Local Demo Mode (saved in this browser). Add Supabase keys in <code>.env</code> for live multi-device sync.
            </span>
          </div>
        )}
      </header>

      <main className="relative z-10 mx-auto max-w-4xl px-4 py-5">
        <Outlet />
      </main>

      {/* Mobile bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-white/10 bg-[#0A130E]/95 px-2 py-1.5 backdrop-blur-md md:hidden">
        <MobileTab to="/" label="Live" icon={<Radio className="h-5 w-5" />} end />
        <MobileTab to="/matches" label="Matches" icon={<CalendarDays className="h-5 w-5" />} />
        <MobileTab to="/teams" label="Teams" icon={<Users className="h-5 w-5" />} />
      </nav>

      <QRCodeModal open={qrOpen} onClose={() => setQrOpen(false)} />
    </div>
  );
}

function NavItem({
  to,
  label,
  icon,
  end,
}: {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
          isActive
            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
            : 'text-slate-400 hover:bg-white/5 hover:text-white'
        }`
      }
    >
      {icon}
      {label}
    </NavLink>
  );
}

function MobileTab({
  to,
  label,
  icon,
  end,
}: {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex flex-col items-center gap-0.5 rounded-xl px-5 py-1.5 text-[11px] font-semibold ${
          isActive ? 'text-emerald-400' : 'text-slate-400'
        }`
      }
    >
      {icon}
      <span>{label}</span>
    </NavLink>
  );
}
