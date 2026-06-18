import { useState, useCallback } from 'react';
import { Movie } from '../data/movies';
import { MoviePool } from './useTmdbMovies';

export interface HandCard {
  movie: Movie;
  /**
   * isPixelated = true  → card was just drawn; poster is blurred to hide hints.
   * isPixelated = false → card survived at least one full turn; poster is clear.
   */
  isPixelated: boolean;
}

export interface GameState {
  phase: 'playing' | 'won' | 'lost';
  lives: number;
  combo: number;
  maxCombo: number;
  timeline: Movie[];
  hand: HandCard[];
  deck: Movie[];
  moviesPlaced: number;
  round: number;
  dailyNumber: number;
  dailyDate: string;
  gameMovies: Movie[];
  movieSource: 'tmdb' | 'fallback';
}

// ─── LCG seeded RNG (deterministic, date-based) ───────────────────────────────
function lcg(seed: number) {
  let s = seed >>> 0; // force unsigned 32-bit
  return function (): number {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ─── Seeded Fisher-Yates shuffle ─────────────────────────────────────────────
function seededShuffle<T>(arr: T[], random: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ─── Reveal helper ───────────────────────────────────────────────────────────
function revealSurvivingCards(hand: HandCard[]): HandCard[] {
  return hand.map(c => ({ ...c, isPixelated: false }));
}

// ─── Date formatting ─────────────────────────────────────────────────────────
function formatDailyDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

// ─── Game initialisation ─────────────────────────────────────────────────────
/**
 * Build a deterministic daily challenge from the provided movie pool.
 *
 * Selection rules:
 *  1. Anchor movie  → must be in pool.anchorIds (curated famous movies).
 *     Pick deterministically from that subset.
 *  2. Remaining 10 → picked from the rest of the pool (filtered, deduped).
 *
 * All players get identical cards on the same calendar day.
 */
export function buildDailyGame(pool: MoviePool): Omit<GameState, 'phase' | 'lives' | 'combo' | 'maxCombo' | 'moviesPlaced' | 'round'> {
  const now = new Date();
  const epoch = new Date('2024-01-01').getTime();
  const dailyNumber = Math.floor((now.getTime() - epoch) / 86400000) + 1;
  const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const random = lcg(seed);
  const dailyDate = formatDailyDate(now);

  const { movies, anchorIds, source } = pool;

  // Split pool into anchor candidates and the rest
  const anchorCandidates = movies.filter(m => anchorIds.has(m.id));
  const nonAnchor = movies.filter(m => !anchorIds.has(m.id));

  // If no anchor candidates found (shouldn't happen), fall back to first movie
  const shuffledAnchors = seededShuffle(anchorCandidates.length > 0 ? anchorCandidates : movies, random);
  const anchor = shuffledAnchors[0];

  // Pick 10 movies from the non-anchor pool (shuffled deterministically)
  const shuffledRest = seededShuffle(nonAnchor.filter(m => m.id !== anchor.id), random);
  const pick10 = shuffledRest.slice(0, 10);

  const hand: HandCard[] = pick10.slice(0, 3).map(movie => ({ movie, isPixelated: true }));
  const deck = pick10.slice(3);

  return {
    timeline: [anchor],
    hand,
    deck,
    dailyNumber,
    dailyDate,
    gameMovies: pick10,
    movieSource: source,
  };
}

// ─── Hook ────────────────────────────────────────────────────────────────────
export function useGameState(pool: MoviePool | null) {
  const [state, setState] = useState<GameState | null>(null);
  const [selectedCard, setSelectedCard] = useState<HandCard | null>(null);
  const [isWrongAnswer, setIsWrongAnswer] = useState(false);

  const initGame = useCallback((moviePool: MoviePool) => {
    const daily = buildDailyGame(moviePool);

    console.log(
      `[Timeline Cinema] Game init — source: ${daily.movieSource}, ` +
      `pool: ${moviePool.movies.length} movies, deck: ${daily.deck.length}, ` +
      `anchor: "${daily.timeline[0].title}" (${daily.timeline[0].year}), ` +
      `daily #${daily.dailyNumber}`
    );

    setState({
      phase: 'playing',
      lives: 2,
      combo: 0,
      maxCombo: 0,
      moviesPlaced: 0,
      round: 1,
      ...daily,
    });
    setSelectedCard(null);
  }, []);

  const placeMovie = useCallback((indexInTimeline: number) => {
    if (!state || !selectedCard || state.phase !== 'playing') return;

    const movie = selectedCard.movie;
    const { timeline } = state;

    // Validate chronological position (same-year = correct)
    let isCorrect = true;
    if (indexInTimeline > 0 && movie.year < timeline[indexInTimeline - 1].year) {
      isCorrect = false;
    }
    if (indexInTimeline < timeline.length && movie.year > timeline[indexInTimeline].year) {
      isCorrect = false;
    }

    if (isCorrect) {
      const newTimeline = [...timeline];
      newTimeline.splice(indexInTimeline, 0, movie);

      const survivingHand = revealSurvivingCards(
        state.hand.filter(c => c.movie.id !== movie.id)
      );

      const newDeck = [...state.deck];
      if (newDeck.length > 0) {
        survivingHand.push({ movie: newDeck.shift()!, isPixelated: true });
      }

      const moviesPlaced = state.moviesPlaced + 1;
      const combo = state.combo + 1;
      const maxCombo = Math.max(state.maxCombo, combo);

      console.log(
        `[Timeline Cinema] ✓ Correct! "${movie.title}" (${movie.year}) ` +
        `at index ${indexInTimeline}. Placed: ${moviesPlaced}/10 | Combo: ${combo}`
      );

      setState(prev => ({
        ...prev!,
        timeline: newTimeline,
        hand: survivingHand,
        deck: newDeck,
        moviesPlaced,
        combo,
        maxCombo,
        round: prev!.round + 1,
        phase: moviesPlaced === 10 ? 'won' : 'playing',
      }));
      setSelectedCard(null);

    } else {
      setIsWrongAnswer(true);
      setTimeout(() => setIsWrongAnswer(false), 400);

      const lives = state.lives - 1;
      const revealedHand = revealSurvivingCards(state.hand);

      console.log(
        `[Timeline Cinema] ✗ Wrong! "${movie.title}" (${movie.year}) ` +
        `at index ${indexInTimeline}. Lives left: ${lives}`
      );

      setState(prev => ({
        ...prev!,
        hand: revealedHand,
        lives,
        combo: 0,
        round: prev!.round + 1,
        phase: lives === 0 ? 'lost' : 'playing',
      }));
      setSelectedCard(null);
    }
  }, [state, selectedCard]);

  /**
   * Called when a card's poster image fails to load at runtime.
   * Removes the broken card from the hand and replaces it with the next
   * deck entry (if any), keeping the hand playable.
   */
  const replaceBrokenCard = useCallback((movieId: number) => {
    setState(prev => {
      if (!prev) return prev;
      const newHand = prev.hand.filter(c => c.movie.id !== movieId);
      const newDeck = [...prev.deck];
      if (newDeck.length > 0) {
        newHand.push({ movie: newDeck.shift()!, isPixelated: true });
      }
      console.warn(`[Timeline Cinema] Replaced broken-poster card id=${movieId}`);
      return { ...prev, hand: newHand, deck: newDeck };
    });
    // If the broken card was selected, deselect it
    setSelectedCard(prev => (prev?.movie.id === movieId ? null : prev));
  }, []);

  return {
    state,
    selectedCard,
    setSelectedCard,
    placeMovie,
    replaceBrokenCard,
    isWrongAnswer,
    initGame,
    pool,
  };
}
