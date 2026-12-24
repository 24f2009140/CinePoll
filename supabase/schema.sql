-- ==============================================================================
-- CINEMA POLL — Supabase PostgreSQL Schema
-- Run this entire script in: Supabase Dashboard -> SQL Editor -> New Query
-- ==============================================================================

-- Ensure pgcrypto is available for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Votes table
CREATE TABLE IF NOT EXISTS public.votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roll_number TEXT NOT NULL,
  movie_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Guarantee one vote per normalized roll number (race-condition safe)
  CONSTRAINT votes_roll_number_unique UNIQUE (roll_number),

  -- Enforce normalized uppercase format matching frontend + API rules:
  -- YY (24|25|26) + VD + S (1|5) + A + Prefix (66|05|01|03|25|02) + 01-71
  CONSTRAINT votes_roll_number_format CHECK (
    roll_number ~ '^(24|25|26)VD(1|5)A(66|05|01|03|25|02)(0[1-9]|[1-6][0-9]|7[01])$'
  ),

  -- Enforce allowed movie IDs
  CONSTRAINT votes_movie_id_allowed CHECK (
    movie_id IN ('mugen_train', 'infinity_war', 'salaar')
  )
);

-- Index for fast aggregate counts per movie
CREATE INDEX IF NOT EXISTS idx_votes_movie_id ON public.votes (movie_id);

-- Index for chronological queries
CREATE INDEX IF NOT EXISTS idx_votes_created_at ON public.votes (created_at DESC);

-- ==============================================================================
-- Row Level Security (RLS)
-- Block ALL direct public (anon / authenticated) access.
-- Only the Vercel server-side API (using SUPABASE_SERVICE_ROLE_KEY) can read/write.
-- ==============================================================================

ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;

-- Explicitly revoke default privileges from public/anon/authenticated roles
REVOKE ALL ON TABLE public.votes FROM PUBLIC;
REVOKE ALL ON TABLE public.votes FROM anon;
REVOKE ALL ON TABLE public.votes FROM authenticated;

-- Grant access strictly to service_role (bypasses RLS by design)
GRANT SELECT, INSERT ON TABLE public.votes TO service_role;

-- Optional: atomic aggregate vote count function (service_role only)
CREATE OR REPLACE FUNCTION public.get_vote_counts()
RETURNS TABLE (movie_id TEXT, vote_count BIGINT)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT m.id AS movie_id, COUNT(v.id)::BIGINT AS vote_count
  FROM (
    VALUES ('mugen_train'::TEXT), ('infinity_war'::TEXT), ('salaar'::TEXT)
  ) AS m(id)
  LEFT JOIN public.votes v ON v.movie_id = m.id
  GROUP BY m.id;
$$;

REVOKE ALL ON FUNCTION public.get_vote_counts() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_vote_counts() FROM anon;
REVOKE ALL ON FUNCTION public.get_vote_counts() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.get_vote_counts() TO service_role;

-- ==============================================================================
-- Movie Suggestions Table ("Movie kavala mama? Ee dabba lo cheppu")
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.movie_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roll_number TEXT NOT NULL,
  suggestion TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT movie_requests_roll_number_unique UNIQUE (roll_number),
  CONSTRAINT movie_requests_suggestion_length CHECK (
    char_length(btrim(suggestion)) BETWEEN 1 AND 300
  )
);

CREATE INDEX IF NOT EXISTS idx_movie_requests_created_at
  ON public.movie_requests (created_at DESC);

ALTER TABLE public.movie_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.movie_requests FROM PUBLIC;
REVOKE ALL ON TABLE public.movie_requests FROM anon;
REVOKE ALL ON TABLE public.movie_requests FROM authenticated;

GRANT SELECT, INSERT ON TABLE public.movie_requests TO service_role;
