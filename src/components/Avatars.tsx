import type { PlayerRole } from '../types/tournament';
import {
  CricketBallSvg,
  CricketBatSvg,
  CricketHelmetSvg,
} from './CricketArt';

export function TeamAvatar({
  name,
  shortName,
  logoUrl,
  size = 'md',
}: {
  name: string;
  shortName: string;
  logoUrl: string | null;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims =
    size === 'sm'
      ? 'h-8 w-8 text-xs rounded-lg'
      : size === 'lg'
        ? 'h-14 w-14 text-base rounded-2xl'
        : 'h-10 w-10 text-sm rounded-xl';

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={name}
        className={`${dims} shrink-0 object-cover border-2 border-amber-300/40 bg-black/40`}
        loading="lazy"
      />
    );
  }

  return (
    <div
      className={`${dims} shrink-0 flex items-center justify-center font-display font-extrabold tracking-wider bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-600 text-black shadow-md`}
    >
      {shortName.slice(0, 3).toUpperCase()}
    </div>
  );
}

export function PlayerAvatar({
  name,
  photoUrl,
  isCaptain,
  size = 'md',
}: {
  name: string;
  photoUrl: string | null;
  isCaptain?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims =
    size === 'sm'
      ? 'h-8 w-8 text-xs'
      : size === 'lg'
        ? 'h-14 w-14 text-base'
        : 'h-11 w-11 text-sm';

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="relative shrink-0">
      {photoUrl ? (
        <img
          src={photoUrl}
          alt={name}
          className={`${dims} rounded-full object-cover border-2 border-emerald-300/50 bg-black/40`}
          loading="lazy"
        />
      ) : (
        <div
          className={`${dims} rounded-full flex items-center justify-center font-display font-extrabold bg-gradient-to-br from-emerald-500/35 to-sky-500/35 text-white border-2 border-emerald-300/30`}
        >
          {initials || '?'}
        </div>
      )}
      {isCaptain && (
        <span
          title="Captain"
          className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-black text-black ring-2 ring-black/80"
        >
          C
        </span>
      )}
    </div>
  );
}

export function RoleBadge({ role }: { role: PlayerRole }) {
  const styles: Record<PlayerRole, string> = {
    Batsman: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
    Bowler: 'bg-rose-500/25 text-rose-200 border-rose-400/50',
    'All-Rounder': 'bg-amber-500/25 text-amber-200 border-amber-400/50',
    'Wicket-Keeper': 'bg-sky-500/25 text-sky-200 border-sky-400/50',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${styles[role]}`}
    >
      {role === 'Batsman' && <CricketBatSvg className="h-3 w-3" />}
      {role === 'Bowler' && <CricketBallSvg className="h-3 w-3" />}
      {role === 'Wicket-Keeper' && <CricketHelmetSvg className="h-3 w-3" />}
      {role === 'All-Rounder' && (
        <>
          <CricketBatSvg className="h-3 w-3" />
          <CricketBallSvg className="h-2.5 w-2.5" />
        </>
      )}
      <span>{role}</span>
    </span>
  );
}
