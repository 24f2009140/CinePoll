import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  createReceiptToken,
  fetchAggregateResults,
  getSupabaseAdmin,
} from './_lib/supabase.js';
import {
  isValidMovieId,
  isValidRollNumber,
  normalizeRollNumber,
} from './_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
  }

  try {
    const body =
      typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body ?? {});

    const rollNumber = normalizeRollNumber(body.rollNumber);
    const movieId = body.movieId;

    if (!rollNumber || !movieId) {
      return res.status(400).json({
        error: 'MISSING_FIELDS',
        message: 'Both rollNumber and movieId are required.',
      });
    }

    if (!isValidRollNumber(rollNumber)) {
      return res.status(400).json({
        error: 'INVALID_ROLL_NUMBER',
        message:
          'Invalid roll number. Expected YYVD(1|5)AXXXX with year 24-26 and valid prefix.',
      });
    }

    if (!isValidMovieId(movieId)) {
      return res.status(400).json({
        error: 'INVALID_MOVIE_ID',
        message: 'Unsupported movie selection.',
      });
    }

    const supabase = getSupabaseAdmin();

    // Atomic insert guarded by PostgreSQL UNIQUE constraint on roll_number
    const { data: inserted, error: insertError } = await supabase
      .from('votes')
      .insert({
        roll_number: rollNumber,
        movie_id: movieId,
      })
      .select('movie_id, created_at')
      .single();

    if (insertError) {
      // Unique constraint violation (duplicate vote or concurrent race condition)
      if (insertError.code === '23505') {
        const { data: existing, error: fetchError } = await supabase
          .from('votes')
          .select('movie_id, created_at')
          .eq('roll_number', rollNumber)
          .maybeSingle();

        if (fetchError || !existing || !isValidMovieId(existing.movie_id)) {
          return res.status(409).json({
            error: 'ALREADY_VOTED',
            message: 'This roll number has already voted. Votes are permanent.',
          });
        }

        const receiptToken = createReceiptToken(rollNumber, existing.movie_id);
        const results = await fetchAggregateResults(supabase);

        return res.status(409).json({
          error: 'ALREADY_VOTED',
          message: 'This roll number has already voted. Votes are permanent and cannot be changed.',
          movieId: existing.movie_id,
          votedAt: existing.created_at,
          receiptToken,
          results,
        });
      }

      console.error('[vote] Supabase insert error:', insertError);
      return res.status(500).json({
        error: 'VOTE_FAILED',
        message: 'Could not record your vote due to a server error. Please try again.',
      });
    }

    const receiptToken = createReceiptToken(rollNumber, inserted.movie_id);
    const results = await fetchAggregateResults(supabase);

    return res.status(201).json({
      status: 'recorded',
      movieId: inserted.movie_id,
      votedAt: inserted.created_at,
      receiptToken,
      results,
    });
  } catch (err) {
    console.error('[vote] Unexpected error:', err);
    return res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Unexpected server error while recording your vote.',
    });
  }
}
