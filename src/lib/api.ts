import type { MovieId } from '../data/movies';

export interface AggregateResults {
  totalVotes: number;
  counts: Record<MovieId, number>;
  percentages: Record<MovieId, number>;
  updatedAt: string;
}

export interface CheckStatusResponse {
  hasVoted: boolean;
  movieId?: MovieId;
  votedAt?: string;
  receiptToken?: string;
  results?: AggregateResults;
}

export interface VoteSuccessResponse {
  status: 'recorded';
  movieId: MovieId;
  votedAt: string;
  receiptToken: string;
  results: AggregateResults;
}

export class ApiError extends Error {
  status: number;
  code: string;
  movieId?: MovieId;
  votedAt?: string;
  receiptToken?: string;
  results?: AggregateResults;

  constructor(
    message: string,
    status: number,
    code: string,
    extra?: {
      movieId?: MovieId;
      votedAt?: string;
      receiptToken?: string;
      results?: AggregateResults;
    }
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.movieId = extra?.movieId;
    this.votedAt = extra?.votedAt;
    this.receiptToken = extra?.receiptToken;
    this.results = extra?.results;
  }
}

async function parseJsonSafe(res: Response): Promise<Record<string, unknown>> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function checkRollStatus(rollNumber: string): Promise<CheckStatusResponse> {
  const res = await fetch('/api/check-status', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rollNumber }),
  });

  const data = await parseJsonSafe(res);

  if (!res.ok) {
    throw new ApiError(
      typeof data.message === 'string'
        ? data.message
        : `Unable to verify roll number (HTTP ${res.status}). Please try again.`,
      res.status,
      typeof data.error === 'string' ? data.error : 'REQUEST_FAILED'
    );
  }

  return data as unknown as CheckStatusResponse;
}

export async function submitVote(
  rollNumber: string,
  movieId: MovieId
): Promise<VoteSuccessResponse> {
  const res = await fetch('/api/vote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rollNumber, movieId }),
  });

  const data = await parseJsonSafe(res);

  if (!res.ok) {
    throw new ApiError(
      typeof data.message === 'string'
        ? data.message
        : `Vote submission failed (HTTP ${res.status}). Please try again.`,
      res.status,
      typeof data.error === 'string' ? data.error : 'VOTE_FAILED',
      {
        movieId: data.movieId as MovieId | undefined,
        votedAt: data.votedAt as string | undefined,
        receiptToken: data.receiptToken as string | undefined,
        results: data.results as AggregateResults | undefined,
      }
    );
  }

  return data as unknown as VoteSuccessResponse;
}

export async function fetchResults(receiptToken: string): Promise<AggregateResults> {
  const res = await fetch('/api/results', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${receiptToken}`,
    },
  });

  const data = await parseJsonSafe(res);

  if (!res.ok) {
    throw new ApiError(
      typeof data.message === 'string' ? data.message : 'Unable to refresh results.',
      res.status,
      typeof data.error === 'string' ? data.error : 'RESULTS_ERROR'
    );
  }

  return data as unknown as AggregateResults;
}

export interface SuggestResponse {
  status: 'saved' | 'already_saved';
  message: string;
}

export async function submitMovieSuggestion(
  receiptToken: string,
  suggestion: string
): Promise<SuggestResponse> {
  const res = await fetch('/api/suggest', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${receiptToken}`,
    },
    body: JSON.stringify({ suggestion }),
  });

  const data = await parseJsonSafe(res);

  if (!res.ok) {
    throw new ApiError(
      typeof data.message === 'string'
        ? data.message
        : `Could not save suggestion (HTTP ${res.status}).`,
      res.status,
      typeof data.error === 'string' ? data.error : 'SUGGEST_FAILED'
    );
  }

  return data as unknown as SuggestResponse;
}
