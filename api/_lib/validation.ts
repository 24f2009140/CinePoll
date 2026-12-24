export const ALLOWED_YEARS = ['24', '25', '26'] as const;
export const ALLOWED_SECTIONS = ['1', '5'] as const;
export const ALLOWED_SUFFIX_PREFIXES = ['66', '05', '01', '03', '25', '02'] as const;
export const ALLOWED_MOVIE_IDS = ['mugen_train', 'infinity_war', 'salaar'] as const;

export type MovieId = (typeof ALLOWED_MOVIE_IDS)[number];

export const ROLL_NUMBER_REGEX = /^(24|25|26)VD(1|5)A(66|05|01|03|25|02)(0[1-9]|[1-6][0-9]|7[01])$/;

export function normalizeRollNumber(input: unknown): string {
  if (typeof input !== 'string') return '';
  return input.trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidRollNumber(roll: string): boolean {
  return ROLL_NUMBER_REGEX.test(roll);
}

export function isValidMovieId(value: unknown): value is MovieId {
  return typeof value === 'string' && (ALLOWED_MOVIE_IDS as readonly string[]).includes(value);
}

export interface AggregateResults {
  totalVotes: number;
  counts: Record<MovieId, number>;
  percentages: Record<MovieId, number>;
  updatedAt: string;
}

export function computePercentages(counts: Record<MovieId, number>): AggregateResults {
  const totalVotes = counts.mugen_train + counts.infinity_war + counts.salaar;
  const pct = (value: number) =>
    totalVotes === 0 ? 0 : Math.round((value / totalVotes) * 1000) / 10;

  return {
    totalVotes,
    counts: {
      mugen_train: counts.mugen_train,
      infinity_war: counts.infinity_war,
      salaar: counts.salaar,
    },
    percentages: {
      mugen_train: pct(counts.mugen_train),
      infinity_war: pct(counts.infinity_war),
      salaar: pct(counts.salaar),
    },
    updatedAt: new Date().toISOString(),
  };
}
