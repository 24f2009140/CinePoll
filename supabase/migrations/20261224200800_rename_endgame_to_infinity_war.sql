-- ==============================================================================
-- Migration: Replace 'endgame' with 'infinity_war'
-- Safe to run even if votes already exist for 'endgame'.
-- ==============================================================================

-- 1. Drop old movie_id constraint
ALTER TABLE public.votes
  DROP CONSTRAINT IF EXISTS votes_movie_id_allowed;

-- 2. Migrate any existing 'endgame' votes to 'infinity_war'
UPDATE public.votes
SET movie_id = 'infinity_war'
WHERE movie_id = 'endgame';

-- 3. Add updated constraint allowing 'infinity_war'
ALTER TABLE public.votes
  ADD CONSTRAINT votes_movie_id_allowed CHECK (
    movie_id IN ('mugen_train', 'infinity_war', 'salaar')
  );

-- 4. Update aggregate RPC function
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
