import type { MovieOption } from '../data/movies';

interface MovieCardProps {
  movie: MovieOption;
  isExpanded: boolean;
  onExpand: (movieId: MovieOption['id']) => void;
  onVoteClick: (movie: MovieOption) => void;
  disabled?: boolean;
}

export function MovieCard({
  movie,
  isExpanded,
  onExpand,
  onVoteClick,
  disabled = false,
}: MovieCardProps) {
  const handleCardClick = () => {
    if (disabled) return;
    onExpand(movie.id);
  };

  return (
    <article
      onClick={handleCardClick}
      tabIndex={0}
      role="button"
      aria-expanded={isExpanded}
      aria-label={`${movie.title} ${movie.subtitle}. ${movie.tag}. Select to reveal vote button.`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          if ((e.target as HTMLElement).tagName !== 'BUTTON') {
            e.preventDefault();
            handleCardClick();
          }
        }
      }}
      style={
        {
          '--card-glow': movie.glowColor,
          '--card-glow-strong': movie.glowStrong,
          '--card-border-hover': movie.borderHover,
          '--card-accent': movie.accentHex,
        } as React.CSSProperties
      }
      className={[
        'group relative flex flex-col bg-[#0C0E14] border-[1.5px] rounded-[2px] overflow-hidden',
        'transition-all duration-300 ease-out cursor-pointer select-none outline-none',
        'focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#08090D]',
        isExpanded
          ? '-translate-y-2.5 scale-[1.02] border-[var(--card-border-hover)] shadow-[var(--card-glow-strong)] z-10'
          : 'border-white/14 shadow-[var(--card-glow)] hover:-translate-y-2.5 hover:scale-[1.02] hover:border-[var(--card-border-hover)] hover:shadow-[var(--card-glow-strong)] hover:z-10',
      ].join(' ')}
    >
      {/* Top accent strip */}
      <div
        aria-hidden="true"
        className="h-[3px] w-full shrink-0 transition-opacity duration-300"
        style={{ background: movie.barGradient }}
      />

      {/* Poster container — preserves full high-res poster dominance */}
      <div className="relative w-full aspect-[2/3] overflow-hidden bg-black">
        <img
          src={movie.poster}
          alt={`${movie.title} ${movie.subtitle} poster`}
          loading="eager"
          decoding="async"
          className={[
            'poster-img w-full h-full object-cover object-top transition-transform duration-500 ease-out',
            isExpanded ? 'scale-[1.03]' : 'group-hover:scale-[1.03]',
          ].join(' ')}
        />

        {/* Subtle bottom atmospheric vignette so card footer blends cleanly */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0C0E14] via-[#0C0E14]/55 to-transparent"
        />

        {/* Subtle comic halftone sheen on hover/expand */}
        <div
          aria-hidden="true"
          className={[
            'pointer-events-none absolute inset-0 bg-halftone transition-opacity duration-300',
            isExpanded ? 'opacity-25' : 'opacity-0 group-hover:opacity-25',
          ].join(' ')}
        />
      </div>

      {/* Title, Tag, and Vote Button Reveal */}
      <div className="relative px-4 pt-3 pb-4 sm:px-5 sm:pt-3.5 sm:pb-5 bg-[#0C0E14] panel-texture flex flex-col flex-1 justify-between">
        <div>
          <h2 className="font-display uppercase tracking-[0.04em] text-2xl sm:text-[1.7rem] leading-[1.02] text-[#F4F3EE]">
            {movie.title}
          </h2>
          <p className="font-condensed uppercase tracking-[0.14em] text-xs sm:text-[13px] text-white/55 mt-0.5 font-semibold">
            {movie.subtitle}
          </p>
          <p
            className="font-mono text-xs sm:text-[13px] mt-2 tracking-[0.02em] font-semibold"
            style={{ color: movie.tagColor }}
          >
            {movie.tag}
          </p>
        </div>

        {/* Explicit VOTE button — hidden until hover (desktop) or tap-expand (mobile) */}
        <div
          className={[
            'grid transition-all duration-300 ease-out',
            isExpanded
              ? 'grid-rows-[1fr] opacity-100 mt-4'
              : 'grid-rows-[0fr] opacity-0 mt-0 group-hover:grid-rows-[1fr] group-hover:opacity-100 group-hover:mt-4 group-focus-within:grid-rows-[1fr] group-focus-within:opacity-100 group-focus-within:mt-4',
          ].join(' ')}
        >
          <div className="overflow-hidden">
            <button
              type="button"
              disabled={disabled}
              onClick={(e) => {
                e.stopPropagation();
                onVoteClick(movie);
              }}
              style={{
                background: movie.barGradient,
              }}
              className="w-full py-3 px-4 font-display uppercase tracking-[0.14em] text-lg sm:text-xl text-white border border-white/25 rounded-[2px] transition-all duration-150 hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
            >
              VOTE
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
