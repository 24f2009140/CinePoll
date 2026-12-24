import { useEffect } from 'react';
import { Loader2, Lock, X } from 'lucide-react';
import type { MovieOption } from '../data/movies';

interface ConfirmModalProps {
  movie: MovieOption | null;
  rollNumber: string;
  isSubmitting: boolean;
  errorMessage: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmModal({
  movie,
  rollNumber,
  isSubmitting,
  errorMessage,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!movie) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [movie, isSubmitting, onCancel]);

  if (!movie) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-vote-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-[3px]"
      onClick={() => {
        if (!isSubmitting) onCancel();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal relative w-full max-w-md bg-[#0E1017] border-[1.5px] border-white/20 rounded-[2px] overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
      >
        <div
          aria-hidden="true"
          className="h-[4px] w-full"
          style={{ background: movie.barGradient }}
        />

        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          aria-label="Close confirmation dialog"
          className="absolute top-3.5 right-3.5 p-1.5 text-white/50 hover:text-white transition-colors disabled:opacity-40"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 sm:p-7 panel-texture">
          <div className="inline-flex items-center gap-2 text-amber-300 font-condensed uppercase tracking-[0.2em] text-xs font-semibold mb-3">
            <Lock className="w-3.5 h-3.5" />
            <span>Final Confirmation</span>
          </div>

          <h3
            id="confirm-vote-title"
            className="font-display uppercase text-3xl sm:text-4xl tracking-[0.03em] leading-none text-[#F4F3EE]"
          >
            LOCK {movie.title}?
          </h3>

          <p className="font-mono text-xs mt-2 font-semibold" style={{ color: movie.tagColor }}>
            {movie.tag}
          </p>

          <p className="text-sm text-[#989CB0] leading-relaxed mt-4">
            Voting as{' '}
            <span className="font-mono font-bold text-[#F4F3EE] tracking-[0.04em]">
              {rollNumber}
            </span>
            . Once confirmed, your vote is permanent and cannot be changed.
          </p>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 px-3.5 py-2.5 bg-red-950/40 border border-red-500/60 text-red-300 text-xs sm:text-sm"
            >
              {errorMessage}
            </div>
          )}

          <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="flex-1 py-3 px-4 border border-white/20 text-white/80 font-condensed uppercase tracking-[0.14em] text-sm font-bold hover:border-white/45 hover:text-white transition-colors disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isSubmitting}
              style={{ background: movie.barGradient }}
              className="flex-1 py-3 px-4 border border-white/25 text-white font-display uppercase tracking-[0.1em] text-lg inline-flex items-center justify-center gap-2 hover:brightness-110 transition-all disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>LOCKING</span>
                </>
              ) : (
                <span>CONFIRM VOTE</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
