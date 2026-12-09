import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { CalendarDays, Eye, LogOut, QrCode, ShieldCheck, Users } from 'lucide-react';
import {
  getSessionEmail,
  onAuthChange,
  signOutAdmin,
} from '../services/tournamentStore';
import { confirmAction, toastInfo } from '../utils/sweetAlert';
import { QRCodeModal } from './QRCodeModal';

export function AdminLayout() {
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  const [qrOpen, setQrOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    getSessionEmail().then(setEmail);
    return onAuthChange(setEmail);
  }, []);

  if (email === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070D0A] text-sm text-slate-400">
        Checking admin session...
      </div>
    );
  }

  if (!email) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = async () => {
    const ok = await confirmAction({
      title: 'Log out of Admin?',
      text: 'You will need your admin password to score matches again.',
      confirmText: 'Log Out',
    });
    if (!ok) return;
    await signOutAdmin();
    toastInfo('Logged out');
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#070D0A] text-[#F4FAF6] pb-10">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0B1410]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-sm font-extrabold text-white">
                KN Box Cricket Admin
              </div>
              <div className="text-[10px] text-slate-400 truncate max-w-[180px]">
                {email}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <QrCode className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">QR</span>
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <Eye className="h-3.5 w-3.5 text-emerald-400" />
              <span>Public</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        <nav className="mx-auto flex max-w-4xl gap-1 px-4 pb-2.5">
          <NavLink
            to="/admin"
            end
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                isActive
                  ? 'bg-emerald-500 text-black'
                  : 'border border-white/10 bg-white/5 text-slate-300 hover:text-white'
              }`
            }
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Matches & Scoring
          </NavLink>
          <NavLink
            to="/admin/teams"
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                isActive
                  ? 'bg-emerald-500 text-black'
                  : 'border border-white/10 bg-white/5 text-slate-300 hover:text-white'
              }`
            }
          >
            <Users className="h-3.5 w-3.5" />
            Teams & Players
          </NavLink>
        </nav>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-5">
        <Outlet />
      </main>

      <QRCodeModal open={qrOpen} onClose={() => setQrOpen(false)} />
    </div>
  );
}
