import type { BallEvent, LiveState, Match, MatchStatus } from '../types/tournament';
import { commitBall } from './tournamentStore';

export interface QueuedBallOp {
  matchId: string;
  clientBallId: string;
  expectedSeq: number;
  event: Omit<BallEvent, 'id' | 'match_id' | 'created_at' | 'client_ball_id'>;
  prevLiveState: LiveState;
  prevStatus: MatchStatus;
  prevWinnerId: string | null;
  prevResultText: string | null;
  nextLiveState: LiveState;
  nextStatus: MatchStatus;
  winnerId: string | null;
  resultText: string | null;
  createdAt: number;
}

const QUEUE_KEY = 'turf_hunter_pending_balls_v1';

export function loadPendingOps(matchId?: string): QueuedBallOp[] {
  const raw = localStorage.getItem(QUEUE_KEY);
  if (!raw) return [];
  try {
    const all = JSON.parse(raw) as QueuedBallOp[];
    return matchId ? all.filter((op) => op.matchId === matchId) : all;
  } catch {
    return [];
  }
}

function saveAllPendingOps(ops: QueuedBallOp[]) {
  if (ops.length === 0) {
    localStorage.removeItem(QUEUE_KEY);
  } else {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(ops));
  }
}

export function enqueueBallOp(op: QueuedBallOp): void {
  const all = loadPendingOps();
  all.push(op);
  saveAllPendingOps(all);
}

export function popLastPendingOpForMatch(matchId: string): QueuedBallOp | null {
  const all = loadPendingOps();
  let lastIdx = -1;
  for (let i = all.length - 1; i >= 0; i--) {
    if (all[i].matchId === matchId) {
      lastIdx = i;
      break;
    }
  }
  if (lastIdx === -1) return null;
  const [popped] = all.splice(lastIdx, 1);
  saveAllPendingOps(all);
  return popped;
}

export function clearPendingOpsForMatch(matchId: string): void {
  const remaining = loadPendingOps().filter((op) => op.matchId !== matchId);
  saveAllPendingOps(remaining);
}

export function isLikelyNetworkError(err: unknown): boolean {
  if (!navigator.onLine) return true;
  const msg = err instanceof Error ? err.message : String(err);
  return /fetch|network|timeout|failed to fetch|load failed|connection/i.test(msg);
}

export async function flushPendingBallOps(
  matchId: string
): Promise<{
  flushedCount: number;
  remainingCount: number;
  latestMatch: Match | null;
  staleError: string | null;
  networkError: boolean;
}> {
  let all = loadPendingOps();
  const targetOps = all.filter((op) => op.matchId === matchId);
  let flushedCount = 0;
  let latestMatch: Match | null = null;

  for (const op of targetOps) {
    try {
      latestMatch = await commitBall({
        matchId: op.matchId,
        clientBallId: op.clientBallId,
        expectedSeq: op.expectedSeq,
        event: op.event,
        nextLiveState: op.nextLiveState,
        nextStatus: op.nextStatus,
        winnerId: op.winnerId,
        resultText: op.resultText,
      });
      flushedCount += 1;
      all = loadPendingOps().filter((x) => x.clientBallId !== op.clientBallId);
      saveAllPendingOps(all);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('STALE_STATE')) {
        // State diverged from another tab/scorer; drop stale queue for this match and reload server state
        clearPendingOpsForMatch(matchId);
        return {
          flushedCount,
          remainingCount: 0,
          latestMatch,
          staleError: msg,
          networkError: false,
        };
      }
      if (isLikelyNetworkError(err)) {
        return {
          flushedCount,
          remainingCount: loadPendingOps(matchId).length,
          latestMatch,
          staleError: null,
          networkError: true,
        };
      }
      throw err;
    }
  }

  return {
    flushedCount,
    remainingCount: loadPendingOps(matchId).length,
    latestMatch,
    staleError: null,
    networkError: false,
  };
}
