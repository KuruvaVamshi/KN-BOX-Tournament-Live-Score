import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Edit2,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabase';
import {
  alertError,
  confirmAction,
  toastSuccess,
} from '../../utils/sweetAlert';
import {
  deletePlayer,
  deleteTeam,
  fetchTournamentBundle,
  resetDemoData,
  savePlayer,
  saveTeam,
  uploadImage,
} from '../../services/tournamentStore';
import type { Player, PlayerRole, Team } from '../../types/tournament';
import { PlayerAvatar, RoleBadge, TeamAvatar } from '../../components/Avatars';

const ROLES: PlayerRole[] = ['Batsman', 'Bowler', 'All-Rounder', 'Wicket-Keeper'];

export function AdminTeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Team modal state
  const [teamModal, setTeamModal] = useState<{
    open: boolean;
    editing: Team | null;
    name: string;
    shortName: string;
    logoUrl: string | null;
  }>({ open: false, editing: null, name: '', shortName: '', logoUrl: null });
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Player modal state
  const [playerModal, setPlayerModal] = useState<{
    open: boolean;
    editing: Player | null;
    teamId: string;
    name: string;
    role: PlayerRole;
    isCaptain: boolean;
    jerseyNumber: string;
    photoUrl: string | null;
  }>({
    open: false,
    editing: null,
    teamId: '',
    name: '',
    role: 'All-Rounder',
    isCaptain: false,
    jerseyNumber: '',
    photoUrl: null,
  });
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [quickUploadingId, setQuickUploadingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const bundle = await fetchTournamentBundle();
      setTeams(bundle.teams);
      setPlayers(bundle.players);
      setSelectedTeamId((prev) =>
        prev && bundle.teams.some((t) => t.id === prev)
          ? prev
          : bundle.teams[0]?.id ?? null
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load teams');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const playersByTeam = useMemo(() => {
    const map: Record<string, Player[]> = {};
    for (const p of players) {
      if (!map[p.team_id]) map[p.team_id] = [];
      map[p.team_id].push(p);
    }
    return map;
  }, [players]);

  const selectedTeam = teams.find((t) => t.id === selectedTeamId) ?? null;
  const selectedSquad = selectedTeam ? playersByTeam[selectedTeam.id] ?? [] : [];

  const openNewTeam = () =>
    setTeamModal({ open: true, editing: null, name: '', shortName: '', logoUrl: null });

  const openEditTeam = (team: Team) =>
    setTeamModal({
      open: true,
      editing: team,
      name: team.name,
      shortName: team.short_name,
      logoUrl: team.logo_url,
    });

  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const url = await uploadImage('teams', file);
      setTeamModal((prev) => ({ ...prev, logoUrl: url }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Logo upload failed';
      setError(msg);
      alertError('Upload Failed', msg);
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamModal.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const fallbackShort = teamModal.name
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 3)
        .toUpperCase();
      const saved = await saveTeam({
        id: teamModal.editing?.id,
        name: teamModal.name,
        short_name: teamModal.shortName.trim() || fallbackShort || 'TM',
        logo_url: teamModal.logoUrl,
      });
      setTeamModal((prev) => ({ ...prev, open: false }));
      await load();
      setSelectedTeamId(saved.id);
      toastSuccess(teamModal.editing ? 'Team updated!' : 'Team added!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save team';
      setError(msg);
      alertError('Could Not Save Team', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTeam = async (team: Team) => {
    const ok = await confirmAction({
      title: `Delete "${team.name}"?`,
      text: 'This will remove the team and all of its players.',
      confirmText: 'Yes, Delete Team',
      danger: true,
    });
    if (!ok) return;
    setError(null);
    try {
      await deleteTeam(team.id);
      await load();
      toastSuccess(`Deleted ${team.name}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not delete team';
      setError(msg);
      alertError('Cannot Delete Team', msg);
    }
  };

  const openNewPlayer = (teamId: string) =>
    setPlayerModal({
      open: true,
      editing: null,
      teamId,
      name: '',
      role: 'All-Rounder',
      isCaptain: false,
      jerseyNumber: '',
      photoUrl: null,
    });

  const openEditPlayer = (p: Player) =>
    setPlayerModal({
      open: true,
      editing: p,
      teamId: p.team_id,
      name: p.name,
      role: p.role,
      isCaptain: p.is_captain,
      jerseyNumber: p.jersey_number !== null ? String(p.jersey_number) : '',
      photoUrl: p.photo_url,
    });

  const handlePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadImage('players', file);
      setPlayerModal((prev) => ({ ...prev, photoUrl: url }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Photo upload failed';
      setError(msg);
      alertError('Upload Failed', msg);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSavePlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerModal.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const parsedJersey = playerModal.jerseyNumber.trim()
        ? Number.parseInt(playerModal.jerseyNumber.trim(), 10)
        : null;
      await savePlayer({
        id: playerModal.editing?.id,
        team_id: playerModal.teamId,
        name: playerModal.name,
        role: playerModal.role,
        is_captain: playerModal.isCaptain,
        jersey_number: Number.isNaN(parsedJersey) ? null : parsedJersey,
        photo_url: playerModal.photoUrl,
      });
      setPlayerModal((prev) => ({ ...prev, open: false }));
      await load();
      toastSuccess(playerModal.editing ? 'Player updated!' : 'Player added!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save player';
      setError(msg);
      alertError('Cannot Save Player', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePlayer = async (p: Player) => {
    const ok = await confirmAction({
      title: `Remove "${p.name}"?`,
      text: 'This player will be removed from the team squad.',
      confirmText: 'Remove Player',
      danger: true,
    });
    if (!ok) return;
    try {
      await deletePlayer(p.id);
      await load();
      toastSuccess(`Removed ${p.name}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to remove player';
      setError(msg);
      alertError('Delete Failed', msg);
    }
  };

  const handleQuickPlayerPhoto = async (
    p: Player,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setQuickUploadingId(p.id);
    setError(null);
    try {
      const url = await uploadImage('players', file);
      await savePlayer({
        id: p.id,
        team_id: p.team_id,
        name: p.name,
        role: p.role,
        is_captain: p.is_captain,
        jersey_number: p.jersey_number,
        photo_url: url,
      });
      await load();
      toastSuccess(`Updated photo for ${p.name}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Quick photo upload failed';
      setError(msg);
      alertError('Photo Upload Failed', msg);
    } finally {
      setQuickUploadingId(null);
    }
  };

  const existingModalCaptain = useMemo(() => {
    if (!playerModal.open || !playerModal.teamId) return null;
    return (
      (playersByTeam[playerModal.teamId] ?? []).find(
        (p) => p.is_captain && p.id !== playerModal.editing?.id
      ) ?? null
    );
  }, [playerModal.open, playerModal.teamId, playerModal.editing?.id, playersByTeam]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white">
            Teams & Players
          </h1>
          <p className="text-xs text-slate-400">
            Photos auto-compress in-browser (~35 KB) to keep storage 100% free.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!isSupabaseConfigured && (
            <button
              type="button"
              onClick={async () => {
                const ok = await confirmAction({
                  title: 'Reset Demo Data?',
                  text: 'Restore sample teams, players, and matches.',
                  confirmText: 'Reset Demo',
                  danger: true,
                });
                if (ok) {
                  resetDemoData();
                  await load();
                  toastSuccess('Demo data reset');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Demo
            </button>
          )}
          <button
            type="button"
            onClick={openNewTeam}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-black tap-feedback hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" /> Add Team
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-48 rounded-2xl bg-[#0E1813] animate-pulse" />
      ) : teams.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0E1813] p-8 text-center text-sm text-slate-400">
          Add your first participating team to begin.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-12">
          {/* Teams List */}
          <div className="space-y-2 md:col-span-5">
            {teams.map((t) => {
              const active = t.id === selectedTeamId;
              const count = (playersByTeam[t.id] ?? []).length;
              return (
                <div
                  key={t.id}
                  onClick={() => setSelectedTeamId(t.id)}
                  className={`cursor-pointer rounded-2xl border p-3 transition-colors ${
                    active
                      ? 'border-emerald-400/50 bg-emerald-500/10'
                      : 'border-white/10 bg-[#0E1813] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <TeamAvatar
                        name={t.name}
                        shortName={t.short_name}
                        logoUrl={t.logo_url}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="truncate font-display text-sm font-bold text-white">
                          {t.name}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {t.short_name} · {count} players
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => openEditTeam(t)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                        aria-label={`Edit ${t.name}`}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTeam(t)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                        aria-label={`Delete ${t.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Squad Players Panel */}
          <div className="rounded-2xl border border-white/10 bg-[#0E1813] p-4 md:col-span-7">
            {selectedTeam ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-white">
                      {selectedTeam.name} Squad
                    </h2>
                    <p className="text-xs text-slate-400">
                      {selectedSquad.length} registered players
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openNewPlayer(selectedTeam.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-black tap-feedback hover:bg-emerald-400"
                  >
                    <UserPlus className="h-3.5 w-3.5" /> Add Player
                  </button>
                </div>

                {selectedSquad.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-400">
                    No players yet. Add at least 2 players before starting a match.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedSquad.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/5 bg-[#070D0A]/70 px-3 py-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <label
                            title={
                              p.photo_url ? 'Change player photo' : 'Upload player photo'
                            }
                            className="relative cursor-pointer group shrink-0"
                          >
                            <PlayerAvatar
                              name={p.name}
                              photoUrl={p.photo_url}
                              isCaptain={p.is_captain}
                              size="md"
                            />
                            <input
                              type="file"
                              accept="image/*"
                              disabled={quickUploadingId === p.id}
                              onChange={(e) => handleQuickPlayerPhoto(p, e)}
                              className="hidden"
                            />
                          </label>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 truncate text-sm font-bold text-white">
                              <span className="truncate">{p.name}</span>
                              {p.is_captain && (
                                <span className="rounded bg-amber-400/20 border border-amber-400/40 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                                  Captain
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                              <RoleBadge role={p.role} />
                              {p.jersey_number !== null && (
                                <span className="font-mono text-[10px] text-slate-400">
                                  #{p.jersey_number}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <label
                            className={`cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-emerald-500/15 hover:text-emerald-300 ${
                              quickUploadingId === p.id ? 'opacity-50 pointer-events-none' : ''
                            }`}
                            title="Add / Change Player Photo"
                            aria-label={`Upload photo for ${p.name}`}
                          >
                            <Camera className="h-3.5 w-3.5" />
                            <input
                              type="file"
                              accept="image/*"
                              disabled={quickUploadingId === p.id}
                              onChange={(e) => handleQuickPlayerPhoto(p, e)}
                              className="hidden"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => openEditPlayer(p)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                            aria-label={`Edit ${p.name}`}
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePlayer(p)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Team Modal */}
      {teamModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0E1813] p-5 shadow-2xl animate-fade-up">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">
                {teamModal.editing ? 'Edit Team' : 'Add Team'}
              </h3>
              <button
                type="button"
                onClick={() => setTeamModal((p) => ({ ...p, open: false }))}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTeam} className="mt-4 space-y-4">
              <div className="flex items-center gap-3">
                <TeamAvatar
                  name={teamModal.name || 'Team'}
                  shortName={teamModal.shortName || 'TM'}
                  logoUrl={teamModal.logoUrl}
                  size="lg"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10">
                  <Upload className="h-3.5 w-3.5 text-emerald-400" />
                  {uploadingLogo ? 'Compressing...' : 'Upload Team Logo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoFile}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Team Name
                </label>
                <input
                  type="text"
                  required
                  value={teamModal.name}
                  onChange={(e) =>
                    setTeamModal((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="e.g. Turf Strikers"
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#070D0A] px-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Short Code (2-4 letters)
                </label>
                <input
                  type="text"
                  maxLength={5}
                  value={teamModal.shortName}
                  onChange={(e) =>
                    setTeamModal((p) => ({
                      ...p,
                      shortName: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="TST"
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#070D0A] px-3.5 py-2.5 font-mono text-sm uppercase text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={saving || uploadingLogo}
                className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-black tap-feedback hover:bg-emerald-400 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Team'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Player Modal */}
      {playerModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0E1813] p-5 shadow-2xl animate-fade-up">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">
                {playerModal.editing ? 'Edit Player' : 'Add Player'}
              </h3>
              <button
                type="button"
                onClick={() => setPlayerModal((p) => ({ ...p, open: false }))}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlayer} className="mt-4 space-y-4">
              <div className="flex items-center gap-3">
                <PlayerAvatar
                  name={playerModal.name || 'Player'}
                  photoUrl={playerModal.photoUrl}
                  isCaptain={playerModal.isCaptain}
                  size="lg"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10">
                    <Upload className="h-3.5 w-3.5 text-emerald-400" />
                    {uploadingPhoto ? 'Compressing...' : 'Upload Player Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoFile}
                      className="hidden"
                    />
                  </label>
                  {playerModal.photoUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setPlayerModal((p) => ({ ...p, photoUrl: null }))
                      }
                      className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Player Name
                </label>
                <input
                  type="text"
                  required
                  value={playerModal.name}
                  onChange={(e) =>
                    setPlayerModal((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="e.g. Aarav Mehta"
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#070D0A] px-3.5 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Role
                  </label>
                  <select
                    value={playerModal.role}
                    onChange={(e) =>
                      setPlayerModal((p) => ({
                        ...p,
                        role: e.target.value as PlayerRole,
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#070D0A] px-3 py-2.5 text-sm text-white focus:border-emerald-400 focus:outline-none"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Jersey # (Optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={playerModal.jerseyNumber}
                    onChange={(e) =>
                      setPlayerModal((p) => ({ ...p, jerseyNumber: e.target.value }))
                    }
                    placeholder="7"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#070D0A] px-3.5 py-2.5 font-mono text-sm text-white focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                    existingModalCaptain && !playerModal.isCaptain
                      ? 'border-white/5 bg-[#070D0A]/40 text-slate-500 cursor-not-allowed'
                      : 'border-white/10 bg-[#070D0A]/70 text-slate-200'
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={Boolean(existingModalCaptain) && !playerModal.isCaptain}
                    checked={playerModal.isCaptain}
                    onChange={(e) =>
                      setPlayerModal((p) => ({ ...p, isCaptain: e.target.checked }))
                    }
                    className="h-4 w-4 accent-emerald-500 disabled:opacity-40"
                  />
                  Team Captain (C)
                </label>
                {existingModalCaptain && (
                  <p className="text-[11px] text-amber-300/90 px-1">
                    <strong>{existingModalCaptain.name}</strong> is already Captain. Edit{' '}
                    <strong>{existingModalCaptain.name}</strong> and uncheck Captain first to change it.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={saving || uploadingPhoto}
                className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-black tap-feedback hover:bg-emerald-400 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Player'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
