import { useEffect, useState } from 'react';
import { Check, Loader2, Lock, RefreshCw, Send } from 'lucide-react';
import { MOVIE_MAP, MOVIES, type MovieId } from '../data/movies';
import { ApiError, submitMovieSuggestion, type AggregateResults } from '../lib/api';

interface ResultsSectionProps {
  votedMovieId: MovieId;
  rollNumber: string;
  receiptToken: string;
  results: AggregateResults;
  isAlreadyVoted: boolean;
  isRefreshing: boolean;
  refreshError: string | null;
  onRefresh: () => void;
}

function useAnimatedNumber(target: number, durationMs = 750): number {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(target);
      return;
    }

    let frameId = 0;
    const start = performance.now();
    const from = display;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + (target - from) * eased);
      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, durationMs]);

  return display;
}

interface ResultBarRowProps {
  movie: (typeof MOVIES)[number];
  count: number;
  percentage: number;
  isUserChoice: boolean;
  barsReady: boolean;
}

function ResultBarRow({ movie, count, percentage, isUserChoice, barsReady }: ResultBarRowProps) {
  const animatedCount = Math.round(useAnimatedNumber(count, 850));
  const animatedPct = useAnimatedNumber(percentage, 850);

  return (
    <div
      className={[
        'relative p-4 sm:p-5 border-[1.5px] rounded-[2px] bg-[#0C0E14] panel-texture transition-colors',
        isUserChoice ? 'border-white/45' : 'border-white/12',
      ].join(' ')}
      style={
        isUserChoice
          ? { boxShadow: movie.glowColor }
          : undefined
      }
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="font-display uppercase tracking-[0.04em] text-2xl sm:text-3xl text-[#F4F3EE] leading-none">
            {movie.title}
          </h3>
          <span className="font-mono text-xs font-semibold" style={{ color: movie.tagColor }}>
            {movie.tag}
          </span>
          {isUserChoice && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-condensed uppercase tracking-[0.16em] font-bold bg-[#F4F3EE] text-[#08090D]">
              YOUR VOTE
            </span>
          )}
        </div>

        <div className="flex items-baseline gap-3 tabular-nums">
          <span className="font-condensed uppercase tracking-[0.12em] text-sm text-[#989CB0]">
            <strong className="text-[#F4F3EE] font-bold text-base sm:text-lg">
              {animatedCount}
            </strong>{' '}
            {count === 1 ? 'vote' : 'votes'}
          </span>
          <span className="font-display text-2xl sm:text-3xl text-[#F4F3EE] min-w-[68px] text-right">
            {animatedPct.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Horizontal animated bar */}
      <div className="w-full h-4 sm:h-5 bg-white/[0.06] border border-white/10 overflow-hidden relative">
        <div
          className="h-full transition-all duration-700 ease-out"
          style={{
            width: barsReady ? `${Math.max(0, Math.min(100, percentage))}%` : '0%',
            background: movie.barGradient,
          }}
        />
      </div>
    </div>
  );
}

export function ResultsSection({
  votedMovieId,
  rollNumber,
  receiptToken,
  results,
  isAlreadyVoted,
  isRefreshing,
  refreshError,
  onRefresh,
}: ResultsSectionProps) {
  const [barsReady, setBarsReady] = useState(false);
  const [suggestion, setSuggestion] = useState('');
  const [isSendingSuggestion, setIsSendingSuggestion] = useState(false);
  const [suggestionMessage, setSuggestionMessage] = useState<string | null>(null);
  const [suggestionError, setSuggestionError] = useState<string | null>(null);
  const [suggestionSaved, setSuggestionSaved] = useState(false);
  const selectedMovie = MOVIE_MAP[votedMovieId];
  const animatedTotal = Math.round(useAnimatedNumber(results.totalVotes, 700));

  useEffect(() => {
    const id = window.setTimeout(() => setBarsReady(true), 80);
    return () => window.clearTimeout(id);
  }, []);

  const handleSuggestionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = suggestion.trim();
    if (!trimmed || isSendingSuggestion || suggestionSaved) return;

    setIsSendingSuggestion(true);
    setSuggestionError(null);
    setSuggestionMessage(null);

    try {
      const resp = await submitMovieSuggestion(receiptToken, trimmed);
      setSuggestionSaved(true);
      setSuggestionMessage(resp.message);
      setSuggestion('');
    } catch (err) {
      setSuggestionError(
        err instanceof ApiError ? err.message : 'Could not send suggestion. Please try again.'
      );
    } finally {
      setIsSendingSuggestion(false);
    }
  };

  return (
    <section
      aria-label="Vote confirmation and live standings"
      className="relative w-full max-w-4xl mx-auto px-4 pt-10 pb-8 sm:pt-14 sm:pb-10"
    >
      {/* Confirmation Header */}
      <div className="animate-reveal text-center mb-10 sm:mb-12">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white/[0.06] border border-white/15 mb-5">
          <Lock className="w-3.5 h-3.5 text-amber-300" />
          <span className="font-mono text-xs tracking-[0.06em] text-white/85">
            {rollNumber}
          </span>
        </div>

        <h1 className="font-display uppercase tracking-[0.04em] text-[clamp(2.8rem,9vw,5.4rem)] leading-[0.95] text-[#F4F3EE]">
          VOTE LOCKED.
        </h1>

        <p className="font-condensed uppercase tracking-[0.16em] text-lg sm:text-xl text-[#989CB0] mt-3 font-semibold">
          {isAlreadyVoted
            ? 'You have already voted. Your choice is permanently recorded.'
            : 'Your choice has been recorded.'}
        </p>

        <p className="text-sm text-white/75 mt-3">
          Recorded pick:{' '}
          <span className="font-bold" style={{ color: selectedMovie.tagColor }}>
            {selectedMovie.title} — {selectedMovie.subtitle}
          </span>
        </p>
      </div>

      {/* Movie suggestion box above polls */}
      <div className="animate-reveal-delay-1 mb-9 p-4 sm:p-5 bg-[#0C0E14] border-[1.5px] border-white/15 rounded-[2px] panel-texture">
        <label
          htmlFor="movie-suggestion-input"
          className="block font-condensed uppercase tracking-[0.14em] text-base sm:text-lg font-bold text-[#F4F3EE] mb-3"
        >
          Movie kavala mama? Ee dabba lo cheppu
        </label>

        {suggestionSaved ? (
          <div className="flex items-center gap-2.5 py-2.5 px-3.5 bg-emerald-950/35 border border-emerald-500/45 text-emerald-300 text-sm">
            <Check className="w-4 h-4 shrink-0" />
            <span>{suggestionMessage ?? 'Your movie suggestion is saved.'}</span>
          </div>
        ) : (
          <form onSubmit={handleSuggestionSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="movie-suggestion-input"
              type="text"
              maxLength={300}
              value={suggestion}
              onChange={(e) => {
                setSuggestion(e.target.value);
                if (suggestionError) setSuggestionError(null);
              }}
              placeholder="Type your movie name..."
              className="flex-1 px-3.5 py-3 bg-[#08090D] border-[1.5px] border-white/20 rounded-[2px] text-sm text-[#F4F3EE] placeholder:text-white/35 outline-none focus:border-amber-400 transition-colors"
            />
            <button
              type="submit"
              disabled={!suggestion.trim() || isSendingSuggestion}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#F4F3EE] text-[#08090D] border-[1.5px] border-[#F4F3EE] rounded-[2px] font-display uppercase tracking-[0.1em] text-base hover:bg-amber-300 hover:border-amber-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isSendingSuggestion ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </>
              )}
            </button>
          </form>
        )}

        {suggestionError && (
          <p role="alert" className="mt-2 text-xs text-red-400">
            {suggestionError}
          </p>
        )}
      </div>

      {/* Results Header */}
      <div className="animate-reveal-delay-1 flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-white/12">
        <div>
          <h2 className="font-display uppercase tracking-[0.06em] text-2xl sm:text-3xl text-[#F4F3EE]">
            LIVE STANDINGS
          </h2>
          <p className="font-condensed uppercase tracking-[0.16em] text-xs text-[#989CB0] mt-0.5">
            {animatedTotal} total {results.totalVotes === 1 ? 'vote' : 'votes'} cast
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-2 px-3.5 py-2 border border-white/20 bg-[#0E1017] text-xs font-condensed uppercase tracking-[0.16em] text-white/85 font-bold hover:border-white/45 hover:text-white transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>{isRefreshing ? 'Refreshing' : 'Refresh'}</span>
        </button>
      </div>

      {refreshError && (
        <p role="alert" className="text-xs text-red-400 mb-3">
          {refreshError}
        </p>
      )}

      {/* Result Rows in exact required order: Demon Slayer, Endgame, Salaar */}
      <div className="animate-reveal-delay-2 flex flex-col gap-3.5">
        {MOVIES.map((movie) => (
          <ResultBarRow
            key={movie.id}
            movie={movie}
            count={results.counts[movie.id] ?? 0}
            percentage={results.percentages[movie.id] ?? 0}
            isUserChoice={movie.id === votedMovieId}
            barsReady={barsReady}
          />
        ))}
      </div>

      <p className="text-center font-condensed uppercase tracking-[0.18em] text-[11px] text-white/40 mt-6">
        Votes are final and cannot be changed or withdrawn.
      </p>
    </section>
  );
}
