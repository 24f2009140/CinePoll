import { useEffect, useState } from 'react';
import { ConfirmModal } from './components/ConfirmModal';
import { Countdown } from './components/Countdown';
import { EntryScreen } from './components/EntryScreen';
import { MovieCard } from './components/MovieCard';
import { ResultsSection } from './components/ResultsSection';
import { MOVIES, type MovieId, type MovieOption } from './data/movies';
import {
  ApiError,
  checkRollStatus,
  fetchResults,
  submitVote,
  type AggregateResults,
} from './lib/api';
import {
  clearLastVotedRoll,
  clearVoteMarker,
  getLastVotedRoll,
  readVoteMarker,
  saveVoteMarker,
} from './lib/voteStorage';

type AppStage = 'entry' | 'voting' | 'results';

export default function App() {
  const [stage, setStage] = useState<AppStage>('entry');
  const [rollNumber, setRollNumber] = useState<string>('');

  // Entry state
  const [isChecking, setIsChecking] = useState(false);
  const [entryError, setEntryError] = useState<string | null>(null);

  // Voting state
  const [expandedMovieId, setExpandedMovieId] = useState<MovieId | null>(null);
  const [pendingMovie, setPendingMovie] = useState<MovieOption | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasVoteLocked, setHasVoteLocked] = useState(false);
  const [voteError, setVoteError] = useState<string | null>(null);

  // Results state (only ever populated after server verifies a recorded vote)
  const [votedMovieId, setVotedMovieId] = useState<MovieId | null>(null);
  const [receiptToken, setReceiptToken] = useState<string | null>(null);
  const [results, setResults] = useState<AggregateResults | null>(null);
  const [isAlreadyVoted, setIsAlreadyVoted] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  // On page refresh / browser restart, re-verify any saved localStorage vote marker with backend
  useEffect(() => {
    const savedRoll = getLastVotedRoll();
    if (!savedRoll) return;

    const marker = readVoteMarker(savedRoll);
    if (!marker) {
      clearLastVotedRoll();
      return;
    }

    let cancelled = false;

    const syncSavedVote = async () => {
      try {
        const status = await checkRollStatus(savedRoll);
        if (cancelled) return;

        if (status.hasVoted && status.movieId && status.receiptToken && status.results) {
          saveVoteMarker(savedRoll, status.movieId, status.votedAt ?? marker.votedAt);
          setRollNumber(savedRoll);
          setVotedMovieId(status.movieId);
          setReceiptToken(status.receiptToken);
          setResults(status.results);
          setIsAlreadyVoted(true);
          setHasVoteLocked(true);
          setStage('results');
        } else {
          // Stale browser marker (e.g., vote deleted by admin) — clear it so voting is allowed again
          clearVoteMarker(savedRoll);
        }
      } catch {
        // Leave user on entry screen if backend is temporarily unreachable; DB remains authoritative
      }
    };

    void syncSavedVote();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleEnter = async (rawRoll: string) => {
    const normalizedRoll = rawRoll.trim().toUpperCase().replace(/\s+/g, '');
    const existingMarker = readVoteMarker(normalizedRoll);

    setEntryError(null);
    setIsChecking(true);

    try {
      // Always verify against the authoritative Supabase backend
      const status = await checkRollStatus(normalizedRoll);
      setRollNumber(normalizedRoll);

      if (status.hasVoted && status.movieId && status.receiptToken && status.results) {
        saveVoteMarker(
          normalizedRoll,
          status.movieId,
          status.votedAt ?? existingMarker?.votedAt ?? new Date().toISOString()
        );
        setVotedMovieId(status.movieId);
        setReceiptToken(status.receiptToken);
        setResults(status.results);
        setIsAlreadyVoted(true);
        setHasVoteLocked(true);
        setStage('results');
      } else {
        // Backend confirms no vote exists — clear any stale localStorage marker
        if (existingMarker) {
          clearVoteMarker(normalizedRoll);
        }
        setHasVoteLocked(false);
        setStage('voting');
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof ApiError) {
        setEntryError(err.message);
      } else {
        setEntryError('Network error while checking roll number. Please try again.');
      }
    } finally {
      setIsChecking(false);
    }
  };

  const handleExpandCard = (movieId: MovieId) => {
    if (hasVoteLocked || isSubmitting) return;
    setExpandedMovieId((prev) => (prev === movieId ? null : movieId));
  };

  const handleOpenConfirm = (movie: MovieOption) => {
    if (hasVoteLocked || isSubmitting) return;
    setVoteError(null);
    setPendingMovie(movie);
  };

  const handleConfirmVote = async () => {
    if (!pendingMovie || !rollNumber || hasVoteLocked || isSubmitting) return;
    setIsSubmitting(true);
    setVoteError(null);

    try {
      const response = await submitVote(rollNumber, pendingMovie.id);
      // Persist browser marker ONLY after backend confirms successful submission
      saveVoteMarker(rollNumber, response.movieId, response.votedAt);
      setHasVoteLocked(true);
      setVotedMovieId(response.movieId);
      setReceiptToken(response.receiptToken);
      setResults(response.results);
      setIsAlreadyVoted(false);
      setPendingMovie(null);
      setStage('results');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'ALREADY_VOTED' && err.movieId && err.receiptToken && err.results) {
          saveVoteMarker(
            rollNumber,
            err.movieId,
            err.votedAt ?? new Date().toISOString()
          );
          setHasVoteLocked(true);
          setVotedMovieId(err.movieId);
          setReceiptToken(err.receiptToken);
          setResults(err.results);
          setIsAlreadyVoted(true);
          setPendingMovie(null);
          setStage('results');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        setVoteError(err.message);
      } else {
        setVoteError('Network error while recording your vote. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRefreshResults = async () => {
    if (!receiptToken) return;
    setIsRefreshing(true);
    setRefreshError(null);

    try {
      const latest = await fetchResults(receiptToken);
      setResults(latest);
    } catch (err) {
      setRefreshError(err instanceof ApiError ? err.message : 'Unable to refresh standings.');
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-cinema-vignette text-[#F4F3EE] overflow-x-hidden">
      {/* Subtle drifting atmospheric glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="ambient-beam absolute -top-24 left-1/4 w-[42rem] h-[28rem] rounded-full bg-red-600/10 blur-[110px]" />
        <div className="ambient-beam absolute bottom-0 right-1/5 w-[38rem] h-[24rem] rounded-full bg-indigo-600/10 blur-[110px]" />
      </div>

      {/* Subtle halftone overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-halftone opacity-55"
      />

      {/* Minimal top strip on voting/results screens */}
      {stage !== 'entry' && (
        <header className="relative z-20 w-full max-w-6xl mx-auto px-4 pt-5 pb-2 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="h-[10px] w-[10px] bg-amber-400 inline-block rotate-45" aria-hidden="true" />
            <span className="font-display uppercase tracking-[0.08em] text-xl text-[#F4F3EE]">
              CINEMA POLL
            </span>
          </div>
          <span className="font-mono text-[11px] sm:text-xs tracking-[0.06em] px-2.5 py-1 bg-white/[0.06] border border-white/15 text-white/80">
            {rollNumber}
          </span>
        </header>
      )}

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col">
        {stage === 'entry' && (
          <EntryScreen
            onContinue={handleEnter}
            isChecking={isChecking}
            serverError={entryError}
            onClearServerError={() => setEntryError(null)}
          />
        )}

        {stage === 'voting' && (
          <main className="w-full max-w-6xl mx-auto px-4 pt-8 pb-6 sm:pt-12 sm:pb-10">
            <div className="animate-reveal text-center max-w-4xl mx-auto mb-10 sm:mb-14">
              <h1 className="font-display uppercase tracking-[0.025em] text-[clamp(2rem,5.2vw,3.65rem)] leading-[1.05] text-[#F4F3EE] text-balance">
                Theater room lo ey movie scenes{' '}
                <span className="text-amber-300">exclusive screening</span>{' '}
                kavalo vote chey mawa
              </h1>
              <p className="font-condensed uppercase tracking-[0.18em] text-xs sm:text-sm text-[#989CB0] mt-4">
                <span className="hidden sm:inline">Hover a poster &amp; hit VOTE</span>
                <span className="sm:hidden">Tap a poster to reveal VOTE</span>
                {' '}&bull; One vote per roll number
              </p>
            </div>

            {/* Movie Cards Grid — exact order: Demon Slayer, Endgame, Salaar */}
            <div className="animate-reveal-delay-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 lg:gap-8 items-start">
              {MOVIES.map((movie) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  isExpanded={expandedMovieId === movie.id}
                  onExpand={handleExpandCard}
                  onVoteClick={handleOpenConfirm}
                  disabled={isSubmitting || hasVoteLocked}
                />
              ))}
            </div>
          </main>
        )}

        {stage === 'results' && votedMovieId && results && receiptToken && (
          <ResultsSection
            votedMovieId={votedMovieId}
            rollNumber={rollNumber}
            receiptToken={receiptToken}
            results={results}
            isAlreadyVoted={isAlreadyVoted}
            isRefreshing={isRefreshing}
            refreshError={refreshError}
            onRefresh={handleRefreshResults}
          />
        )}

        {/* Live Countdown below voting / results section */}
        {stage !== 'entry' && <Countdown />}
      </div>

      {/* Subtle footer */}
      <footer className="relative z-10 w-full py-5 px-4 text-center border-t border-white/[0.06]">
        <p className="font-condensed uppercase tracking-[0.22em] text-[11px] text-white/35">
          CINEMA POLL &bull; ONE VOTE &bull; PERMANENT RECORD
        </p>
      </footer>

      {/* Explicit vote confirmation modal */}
      <ConfirmModal
        movie={pendingMovie}
        rollNumber={rollNumber}
        isSubmitting={isSubmitting}
        errorMessage={voteError}
        onCancel={() => {
          if (!isSubmitting) {
            setPendingMovie(null);
            setVoteError(null);
          }
        }}
        onConfirm={() => {
          void handleConfirmVote();
        }}
      />
    </div>
  );
}
