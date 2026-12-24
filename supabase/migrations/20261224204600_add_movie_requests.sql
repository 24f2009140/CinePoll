-- ==============================================================================
-- Migration: Add movie_requests table for post-vote movie suggestions
-- ("Movie kavala mama? Ee dabba lo cheppu")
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
