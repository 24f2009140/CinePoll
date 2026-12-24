-- ==============================================================================
-- CINEMA POLL — Admin SQL Queries
-- Run any individual query below inside: Supabase Dashboard -> SQL Editor
-- ==============================================================================

-- 1. WHO HAS VOTED (all voters sorted by latest first, IST timestamp)
SELECT
  roll_number,
  CASE movie_id
    WHEN 'mugen_train' THEN 'Demon Slayer: Mugen Train'
    WHEN 'infinity_war' THEN 'Avengers: Infinity War'
    WHEN 'salaar' THEN 'Salaar: Part 1 - Ceasefire'
    ELSE movie_id
  END AS movie_name,
  movie_id,
  (created_at AT TIME ZONE 'Asia/Kolkata') AS voted_at_ist
FROM public.votes
ORDER BY created_at DESC;

-- 2. TOTAL COUNTS PER MOVIE
SELECT
  movie_id,
  COUNT(*)::INT AS total_votes
FROM public.votes
GROUP BY movie_id
ORDER BY total_votes DESC;

-- 3. MOVIE SUGGESTIONS ("Movie kavala mama? Ee dabba lo cheppu")
SELECT
  r.roll_number,
  r.suggestion,
  v.movie_id AS voted_for,
  (r.created_at AT TIME ZONE 'Asia/Kolkata') AS submitted_at_ist
FROM public.movie_requests r
LEFT JOIN public.votes v ON v.roll_number = r.roll_number
ORDER BY r.created_at DESC;

-- 4. SEARCH A SPECIFIC ROLL NUMBER
-- Replace '24VD1A6601' with the roll number you want to check
SELECT
  roll_number,
  movie_id,
  (created_at AT TIME ZONE 'Asia/Kolkata') AS voted_at_ist
FROM public.votes
WHERE roll_number = '24VD1A6601';
