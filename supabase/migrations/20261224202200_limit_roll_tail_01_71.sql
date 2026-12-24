-- ==============================================================================
-- Migration: Restrict final two roll number digits to 01-71
-- ==============================================================================

ALTER TABLE public.votes
  DROP CONSTRAINT IF EXISTS votes_roll_number_format;

ALTER TABLE public.votes
  ADD CONSTRAINT votes_roll_number_format CHECK (
    roll_number ~ '^(24|25|26)VD(1|5)A(66|05|01|03|25|02)(0[1-9]|[1-6][0-9]|7[01])$'
  ) NOT VALID;
