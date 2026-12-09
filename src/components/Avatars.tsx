import type { PlayerRole } from '../types/tournament';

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
        className={`${dims} shrink-0 object-cover border border-white/10 bg-[#0E1813]`}
        loading="lazy"
      />
    );
  }

  return (
    <div
      className={`${dims} shrink-0 flex items-center justify-center font-display font-bold tracking-wider bg-gradient-to-br from-emerald-500/25 to-emerald-900/40 text-emerald-300 border border-emerald-500/30`}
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
          className={`${dims} rounded-full object-cover border border-white/15 bg-[#0E1813]`}
          loading="lazy"
        />
      ) : (
        <div
          className={`${dims} rounded-full flex items-center justify-center font-display font-bold bg-[#14231B] text-emerald-200 border border-white/10`}
        >
          {initials || '?'}
        </div>
      )}
      {isCaptain && (
        <span
          title="Captain"
          className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[9px] font-extrabold text-black ring-2 ring-[#070D0A]"
        >
          C
        </span>
      )}
    </div>
  );
}

export function RoleBadge({ role }: { role: PlayerRole }) {
  const styles: Record<PlayerRole, string> = {
    Batsman: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    Bowler: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    'All-Rounder': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    'Wicket-Keeper': 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ${styles[role]}`}
    >
      {role}
    </span>
  );
}
