import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  fetchAggregateResults,
  getSupabaseAdmin,
  verifyReceiptToken,
} from './_lib/supabase.js';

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
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use GET.' });
  }

  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(403).json({
        error: 'RESULTS_LOCKED',
        message: 'Cast your vote first to unlock live results.',
      });
    }

    const verified = verifyReceiptToken(token);
    if (!verified) {
      return res.status(403).json({
        error: 'INVALID_RECEIPT',
        message: 'Valid vote receipt required to access results.',
      });
    }

    const supabase = getSupabaseAdmin();

    // Double-check against the database that this roll number genuinely voted
    const { data: existing, error } = await supabase
      .from('votes')
      .select('id')
      .eq('roll_number', verified.rollNumber)
      .maybeSingle();

    if (error) {
      console.error('[results] Supabase check failed:', error);
      return res.status(500).json({
        error: 'DATABASE_ERROR',
        message: 'Could not verify vote status right now.',
      });
    }

    if (!existing) {
      return res.status(403).json({
        error: 'RESULTS_LOCKED',
        message: 'Results are only visible after voting.',
      });
    }

    const results = await fetchAggregateResults(supabase);
    return res.status(200).json(results);
  } catch (err) {
    console.error('[results] Unexpected error:', err);
    return res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Failed to load results.',
    });
  }
}
