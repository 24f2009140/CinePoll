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
    if (!rollNumber) {
      return res.status(400).json({
        error: 'MISSING_ROLL_NUMBER',
        message: 'Roll number is required.',
      });
    }

    if (!isValidRollNumber(rollNumber)) {
      return res.status(400).json({
        error: 'INVALID_ROLL_NUMBER',
        message:
          'Invalid roll number format. Allowed years: 24, 25, 26; section: 1 or 5; prefix: 66, 05, 01, 03, 25, 02.',
      });
    }

    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from('votes')
      .select('movie_id, created_at')
      .eq('roll_number', rollNumber)
      .maybeSingle();

    if (error) {
      console.error('[check-status] Supabase query failed:', error);
      return res.status(500).json({
        error: 'DATABASE_ERROR',
        message: 'Unable to verify roll number right now. Please try again.',
      });
    }

    if (!data) {
      // Never leak results before the user votes
      return res.status(200).json({
        hasVoted: false,
      });
    }

    if (!isValidMovieId(data.movie_id)) {
      return res.status(500).json({
        error: 'DATA_INTEGRITY_ERROR',
        message: 'Stored vote record is invalid.',
      });
    }

    const receiptToken = createReceiptToken(rollNumber, data.movie_id);
    const results = await fetchAggregateResults(supabase);

    return res.status(200).json({
      hasVoted: true,
      movieId: data.movie_id,
      votedAt: data.created_at,
      receiptToken,
      results,
    });
  } catch (err) {
    console.error('[check-status] Unexpected error:', err);
    return res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Something went wrong on the server. Please try again.',
    });
  }
}
