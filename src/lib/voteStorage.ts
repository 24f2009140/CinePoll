import type { MovieId } from '../data/movies';

const VOTE_KEY_PREFIX = 'cinema_poll_voted_';
const LAST_VOTED_ROLL_KEY = 'cinema_poll_last_voted_roll';

export interface StoredVoteMarker {
  voted: true;
  movieId: MovieId;
  votedAt: string;
}

function normalizeKeyRoll(rollNumber: string): string {
  return rollNumber.trim().toUpperCase().replace(/\s+/g, '');
}

export function getVoteStorageKey(rollNumber: string): string {
  return `${VOTE_KEY_PREFIX}${normalizeKeyRoll(rollNumber)}`;
}

export function saveVoteMarker(
  rollNumber: string,
  movieId: MovieId,
  votedAt: string = new Date().toISOString()
): void {
  try {
    const normalized = normalizeKeyRoll(rollNumber);
    if (!normalized) return;
    const payload: StoredVoteMarker = {
      voted: true,
      movieId,
      votedAt,
    };
    window.localStorage.setItem(getVoteStorageKey(normalized), JSON.stringify(payload));
    window.localStorage.setItem(LAST_VOTED_ROLL_KEY, normalized);
  } catch {
    // Storage unavailable (private mode / quota) — server DB remains authoritative.
  }
}

export function readVoteMarker(rollNumber: string): StoredVoteMarker | null {
  try {
    const normalized = normalizeKeyRoll(rollNumber);
    if (!normalized) return null;
    const raw = window.localStorage.getItem(getVoteStorageKey(normalized));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredVoteMarker>;
    if (
      parsed &&
      parsed.voted === true &&
      typeof parsed.movieId === 'string' &&
      typeof parsed.votedAt === 'string'
    ) {
      return {
        voted: true,
        movieId: parsed.movieId as MovieId,
        votedAt: parsed.votedAt,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearVoteMarker(rollNumber: string): void {
  try {
    const normalized = normalizeKeyRoll(rollNumber);
    if (!normalized) return;
    window.localStorage.removeItem(getVoteStorageKey(normalized));
    if (window.localStorage.getItem(LAST_VOTED_ROLL_KEY) === normalized) {
      window.localStorage.removeItem(LAST_VOTED_ROLL_KEY);
    }
  } catch {
    // Ignore storage errors safely.
  }
}

export function getLastVotedRoll(): string | null {
  try {
    const raw = window.localStorage.getItem(LAST_VOTED_ROLL_KEY);
    if (!raw) return null;
    const normalized = normalizeKeyRoll(raw);
    return normalized || null;
  } catch {
    return null;
  }
}

export function clearLastVotedRoll(): void {
  try {
    window.localStorage.removeItem(LAST_VOTED_ROLL_KEY);
  } catch {
    // Ignore storage errors safely.
  }
}
