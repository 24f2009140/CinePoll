import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getSupabaseAdmin, verifyReceiptToken } from './_lib/supabase.js';

function extractToken(req: VercelRequest): string {
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  const custom = req.headers['x-vote-receipt'];
  if (typeof custom === 'string') return custom.trim();
  return '';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
  }

  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(403).json({
        error: 'VOTE_REQUIRED',
        message: 'Cast your vote first to submit a movie suggestion.',
      });
    }

    const verified = verifyReceiptToken(token);
    if (!verified) {
      return res.status(403).json({
        error: 'INVALID_RECEIPT',
        message: 'Valid vote receipt required.',
      });
    }

    const body =
      typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body ?? {});

    const suggestion = typeof body.suggestion === 'string' ? body.suggestion.trim() : '';
    if (!suggestion) {
      return res.status(400).json({
        error: 'EMPTY_SUGGESTION',
        message: 'Type a movie name before sending.',
      });
    }

    if (suggestion.length > 300) {
      return res.status(400).json({
        error: 'TOO_LONG',
        message: 'Keep your suggestion under 300 characters.',
      });
    }

    const supabase = getSupabaseAdmin();

    // Confirm the voter exists in votes
    const { data: voter, error: voterErr } = await supabase
      .from('votes')
      .select('id')
      .eq('roll_number', verified.rollNumber)
      .maybeSingle();

    if (voterErr) {
      console.error('[suggest] Voter verification failed:', voterErr);
      return res.status(500).json({
        error: 'DATABASE_ERROR',
        message: 'Could not verify vote status right now.',
      });
    }

    if (!voter) {
      return res.status(403).json({
        error: 'VOTE_REQUIRED',
        message: 'Vote first to send a movie suggestion.',
      });
    }

    const { error: insertErr } = await supabase.from('movie_requests').insert({
      roll_number: verified.rollNumber,
      suggestion,
    });

    if (insertErr) {
      if (insertErr.code === '23505') {
        return res.status(200).json({
          status: 'already_saved',
          message: 'Your movie suggestion is already recorded.',
        });
      }
      console.error('[suggest] Insert failed:', insertErr);
      return res.status(500).json({
        error: 'DATABASE_ERROR',
        message: 'Could not save your suggestion. Please try again.',
      });
    }

    return res.status(201).json({
      status: 'saved',
      message: 'Got it mawa! Your movie suggestion is saved.',
    });
  } catch (err) {
    console.error('[suggest] Unexpected error:', err);
    return res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Unexpected server error.',
    });
  }
}
