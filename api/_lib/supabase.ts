import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  computePercentages,
  type AggregateResults,
  type MovieId,
} from './validation.js';

let cachedClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const url =
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL;

  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      'Server misconfiguration: set SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY). Do not use a publishable/anon key for server-side voting.'
    );
  }

  cachedClient = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return cachedClient;
}

function getReceiptSecret(): string {
  const configured = process.env.VOTE_RECEIPT_SECRET;
  if (configured && configured.length >= 16) return configured;

  // Deterministic server-only fallback derived from the service key if omitted
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    '';
  if (!serviceKey) {
    throw new Error('Server misconfiguration: missing secret for receipt signing.');
  }
  return crypto.createHash('sha256').update(`cinema-poll-receipt:${serviceKey}`).digest('hex');
}

export function createReceiptToken(rollNumber: string, movieId: MovieId): string {
  const payload = Buffer.from(
    JSON.stringify({ r: rollNumber, m: movieId, t: Date.now() })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getReceiptSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyReceiptToken(
  token: string
): { rollNumber: string; movieId: MovieId } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, providedSig] = parts;
    if (!payload || !providedSig) return null;

    const expectedSig = crypto
      .createHmac('sha256', getReceiptSecret())
      .update(payload)
      .digest('base64url');

    const a = Buffer.from(providedSig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      r?: unknown;
      m?: unknown;
    };
    if (typeof parsed.r !== 'string' || typeof parsed.m !== 'string') return null;

    return { rollNumber: parsed.r, movieId: parsed.m as MovieId };
  } catch {
    return null;
  }
}

export async function fetchAggregateResults(supabase: SupabaseClient): Promise<AggregateResults> {
  const counts: Record<MovieId, number> = {
    mugen_train: 0,
    infinity_war: 0,
    salaar: 0,
  };

  // Prefer the dedicated SQL aggregate RPC function when present
  const { data: rpcData, error: rpcError } = await supabase.rpc('get_vote_counts');

  if (!rpcError && Array.isArray(rpcData)) {
    for (const row of rpcData as Array<{ movie_id: string; vote_count: number | string }>) {
      if (row.movie_id in counts) {
        counts[row.movie_id as MovieId] = Number(row.vote_count) || 0;
      }
    }
    return computePercentages(counts);
  }

  // Fallback: parallel exact head counts per movie (zero voter rows exposed)
  const movieIds: MovieId[] = ['mugen_train', 'infinity_war', 'salaar'];
  const countResults = await Promise.all(
    movieIds.map(async (id) => {
      const { count, error } = await supabase
        .from('votes')
        .select('id', { count: 'exact', head: true })
        .eq('movie_id', id);

      if (error) throw error;
      return { id, count: count ?? 0 };
    })
  );

  for (const item of countResults) {
    counts[item.id] = item.count;
  }

  return computePercentages(counts);
}
