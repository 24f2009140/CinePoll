export type MovieId = 'mugen_train' | 'infinity_war' | 'salaar';

export interface MovieOption {
  id: MovieId;
  title: string;
  subtitle: string;
  tag: string;
  poster: string;
  accentHex: string;
  secondaryHex: string;
  glowColor: string;
  glowStrong: string;
  borderHover: string;
  barGradient: string;
  tagColor: string;
}

/**
 * Exact display order required by user:
 * 1. Demon Slayer: Mugen Train
 * 2. Avengers: Infinity War
 * 3. Salaar
 */
export const MOVIES: MovieOption[] = [
  {
    id: 'mugen_train',
    title: 'DEMON SLAYER',
    subtitle: 'MUGEN TRAIN',
    tag: '[Otaku bolte]',
    poster: '/posters/demon-slayer.jpg',
    accentHex: '#F97316',
    secondaryHex: '#9F1239',
    glowColor: '0 22px 60px -15px rgba(225, 29, 72, 0.42), 0 0 40px -12px rgba(249, 115, 22, 0.3)',
    glowStrong: '0 30px 90px -12px rgba(225, 29, 72, 0.7), 0 0 65px -8px rgba(249, 115, 22, 0.55)',
    borderHover: 'rgba(249, 115, 22, 0.85)',
    barGradient: 'linear-gradient(90deg, #7F1D1D 0%, #DC2626 52%, #F97316 100%)',
    tagColor: '#FDBA74',
  },
  {
    id: 'infinity_war',
    title: 'AVENGERS',
    subtitle: 'INFINITY WAR',
    tag: '[Marvel Fan]',
    poster: '/posters/infinity-war.jpg?v=2',
    accentHex: '#A78BFA',
    secondaryHex: '#C9A227',
    glowColor: '0 22px 60px -15px rgba(99, 102, 241, 0.42), 0 0 40px -12px rgba(168, 85, 247, 0.32)',
    glowStrong: '0 30px 90px -12px rgba(99, 102, 241, 0.72), 0 0 65px -8px rgba(201, 162, 39, 0.48)',
    borderHover: 'rgba(167, 139, 250, 0.88)',
    barGradient: 'linear-gradient(90deg, #1E3A8A 0%, #6D28D9 58%, #C9A227 100%)',
    tagColor: '#DDD6FE',
  },
  {
    id: 'salaar',
    title: 'SALAAR',
    subtitle: 'PART 1 — CEASEFIRE',
    tag: '[TFI Bhakt]',
    poster: '/posters/salaar.jpg',
    accentHex: '#F59E0B',
    secondaryHex: '#B91C1C',
    glowColor: '0 22px 60px -15px rgba(185, 28, 28, 0.42), 0 0 40px -12px rgba(217, 119, 6, 0.28)',
    glowStrong: '0 30px 90px -12px rgba(185, 28, 28, 0.72), 0 0 65px -8px rgba(245, 158, 11, 0.52)',
    borderHover: 'rgba(245, 158, 11, 0.85)',
    barGradient: 'linear-gradient(90deg, #27272A 0%, #991B1B 48%, #F59E0B 100%)',
    tagColor: '#FCD34D',
  },
];

export const MOVIE_MAP: Record<MovieId, MovieOption> = {
  mugen_train: MOVIES[0],
  infinity_war: MOVIES[1],
  salaar: MOVIES[2],
};
