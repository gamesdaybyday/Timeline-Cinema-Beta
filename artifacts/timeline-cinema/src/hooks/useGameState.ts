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
  phase: 'playing' | 'won' | 'lost' | 'error';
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
  /** The first 10 movies selected for the game — used for the "movies watched" result screen. */
  gameMovies: Movie[];
  movieSource: 'tmdb' | 'fallback';
  errorMessage?: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────
const HAND_SIZE = 3;
const PLACEMENTS_TO_WIN = 10;
/**
 * Total movies to pick per game.
 *
 * Hand starts with HAND_SIZE (3) cards.
 * We need PLACEMENTS_TO_WIN (10) placements, each requiring a fresh draw.
 * So we need at least HAND_SIZE + PLACEMENTS_TO_WIN = 13 movies.
 * We pick TOTAL_PICK (20) as a generous buffer against broken poster
 * replacements consuming deck cards unexpectedly.
 */
const TOTAL_PICK = 20;
const MIN_REQUIRED = HAND_SIZE + PLACEMENTS_TO_WIN; // 13

// ─── LCG seeded RNG (deterministic, date-based) ───────────────────────────────
function lcg(seed: number) {
  let s = seed >>> 0;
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

// ─── Draw helper — fills hand to HAND_SIZE from the deck ─────────────────────
function drawToFull(hand: HandCard[], deck: Movie[]): { hand: HandCard[]; deck: Movie[] } {
  const newHand = [...hand];
  const newDeck = [...deck];
  while (newHand.length < HAND_SIZE && newDeck.length > 0) {
    newHand.push({ movie: newDeck.shift()!, isPixelated: true });
  }
  return { hand: newHand, deck: newDeck };
}

// ─── Date formatting ─────────────────────────────────────────────────────────
function formatDailyDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

// ─── Balanced deck builder ────────────────────────────────────────────────────
/**
 * Fills up to `targetCount` movies from `shuffledPool` using preference slots.
 *
 * Preferences (soft — skipped gracefully if not satisfiable):
 *   • 2+ pre-1990 films
 *   • 2+ films from 1990–2000
 *   • 1+ animated film
 *   • 1+ comedy or musical
 *   • 1+ drama (non-superhero)
 *   • max 2 superhero films total
 *   • max 1 film per franchise
 *
 * The pool must already be seeded-shuffled so picks are deterministic.
 */
function buildBalancedPick(shuffledPool: Movie[], targetCount: number): Movie[] {
  const selected: Movie[] = [];
  const usedFranchises = new Set<string>();
  let superheroCount = 0;
  const MAX_SUPERHERO = 2;

  function canAdd(m: Movie): boolean {
    if (selected.some(s => s.id === m.id)) return false;
    const genres = m.genres ?? [];
    if (genres.includes('superhero') && superheroCount >= MAX_SUPERHERO) return false;
    if (m.franchise && usedFranchises.has(m.franchise)) return false;
    return true;
  }

  function tryAdd(m: Movie): boolean {
    if (!canAdd(m)) return false;
    selected.push(m);
    const genres = m.genres ?? [];
    if (genres.includes('superhero')) superheroCount++;
    if (m.franchise) usedFranchises.add(m.franchise);
    return true;
  }

  /** Pick up to `limit` movies from `candidates`, respecting all caps. */
  function pickUpTo(candidates: Movie[], limit: number): void {
    let n = 0;
    for (const m of candidates) {
      if (n >= limit || selected.length >= targetCount) break;
      if (tryAdd(m)) n++;
    }
  }

  // ── Preference slots ──────────────────────────────────────────────────────

  // Slot A: at least 2 pre-1990 films  (varied eras = timeline spread)
  pickUpTo(shuffledPool.filter(m => m.year < 1990), 2);

  // Slot B: at least 2 films from 1990–2000
  pickUpTo(shuffledPool.filter(m => m.year >= 1990 && m.year <= 2000), 2);

  // Slot C: at least 1 animated film
  pickUpTo(shuffledPool.filter(m => (m.genres ?? []).includes('animated')), 1);

  // Slot D: at least 1 comedy or musical  (not yet selected)
  pickUpTo(
    shuffledPool.filter(m => {
      const g = m.genres ?? [];
      return g.includes('comedy') || g.includes('musical');
    }),
    1,
  );

  // Slot E: at least 1 drama (non-superhero, not yet selected)
  pickUpTo(
    shuffledPool.filter(m => {
      const g = m.genres ?? [];
      return g.includes('drama') && !g.includes('superhero');
    }),
    1,
  );

  // Slot F: fill remainder freely (franchise + superhero caps still apply)
  pickUpTo(shuffledPool, targetCount);

  return selected;
}

// ─── Game initialisation ─────────────────────────────────────────────────────
/**
 * Build a deterministic balanced daily challenge from the provided movie pool.
 *
 * Anchor selection: seeded pick from high-recognition movies (isAnchorEligible /
 * anchorIds). The anchor counts toward franchise/superhero caps for the deck.
 *
 * Deck selection: balanced via buildBalancedPick() — ensures era spread, genre
 * variety, franchise diversity, and capped superhero count.
 *
 * Picks TOTAL_PICK (20) movies so the deck stays full even if broken-poster
 * replacements consume extra cards during play.
 */
export function buildDailyGame(pool: MoviePool): Omit<GameState, 'phase' | 'lives' | 'combo' | 'maxCombo' | 'moviesPlaced' | 'round'> {
  const now = new Date();
  const epoch = new Date('2024-01-01').getTime();
  const dailyNumber = Math.floor((now.getTime() - epoch) / 86400000) + 1;
  const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const random = lcg(seed);
  const dailyDate = formatDailyDate(now);

  const { movies, anchorIds, source } = pool;

  // ── Anchor selection ──────────────────────────────────────────────────────
  // Prefer movies tagged isAnchorEligible; fall back to anchorIds; last resort: all movies.
  const anchorPool = movies.filter(m =>
    m.isAnchorEligible !== undefined
      ? m.isAnchorEligible
      : anchorIds.has(m.id)
  );
  const shuffledAnchors = seededShuffle(anchorPool.length > 0 ? anchorPool : movies, random);
  const anchor = shuffledAnchors[0];

  // ── Balanced deck from full remaining pool ────────────────────────────────
  // The deck can include any movie (not just non-anchor-eligible ones) so the
  // game features iconic films throughout — not just as the opening anchor.
  const remainingPool = seededShuffle(movies.filter(m => m.id !== anchor.id), random);
  const pickN = buildBalancedPick(remainingPool, TOTAL_PICK);

  // ── Validate pool size ────────────────────────────────────────────────────
  if (pickN.length < MIN_REQUIRED) {
    console.error(
      `[Timeline Cinema] ⚠️  Pool too small! Got ${pickN.length} movies, need ${MIN_REQUIRED}. ` +
      `Total pool: ${movies.length}`
    );
    return {
      timeline: [anchor],
      hand: [],
      deck: pickN,
      dailyNumber,
      dailyDate,
      gameMovies: pickN.slice(0, PLACEMENTS_TO_WIN),
      movieSource: source,
      errorMessage: 'Not enough movies loaded. Please refresh the challenge.',
    };
  }

  // ── Compute genre/era breakdown for debug log ─────────────────────────────
  const game10 = pickN.slice(0, PLACEMENTS_TO_WIN);
  const pre1990   = game10.filter(m => m.year < 1990).length;
  const era90s    = game10.filter(m => m.year >= 1990 && m.year <= 2000).length;
  const animated  = game10.filter(m => (m.genres ?? []).includes('animated')).length;
  const superhero = game10.filter(m => (m.genres ?? []).includes('superhero')).length;
  const comedy    = game10.filter(m => (m.genres ?? []).includes('comedy') || (m.genres ?? []).includes('musical')).length;
  const drama     = game10.filter(m => (m.genres ?? []).includes('drama')).length;

  // gameMovies = first 10 of the balanced pick (shown on the result screen)
  const gameMovies = game10;
  const initialHand: HandCard[] = pickN.slice(0, HAND_SIZE).map(movie => ({ movie, isPixelated: true }));
  const deck = pickN.slice(HAND_SIZE);

  console.log(
    `[Timeline Cinema] 🃏 Game built — ` +
    `pool: ${movies.length}, picked: ${pickN.length}, ` +
    `anchor: "${anchor.title}" (${anchor.year}), ` +
    `hand: ${initialHand.length}, deck: ${deck.length} | ` +
    `game10 → pre1990:${pre1990} 90s:${era90s} animated:${animated} superhero:${superhero} comedy:${comedy} drama:${drama}`
  );

  return {
    timeline: [anchor],
    hand: initialHand,
    deck,
    dailyNumber,
    dailyDate,
    gameMovies,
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

    const initialPhase: GameState['phase'] = daily.errorMessage ? 'error' : 'playing';

    setState({
      phase: initialPhase,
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

      // Remove played card, reveal survivors, then fill hand back to HAND_SIZE
      const survivors = revealSurvivingCards(state.hand.filter(c => c.movie.id !== movie.id));
      const { hand: newHand, deck: newDeck } = drawToFull(survivors, state.deck);

      const moviesPlaced = state.moviesPlaced + 1;
      const combo = state.combo + 1;
      const maxCombo = Math.max(state.maxCombo, combo);

      console.log(
        `[Timeline Cinema] ✓ Placed "${movie.title}" (${movie.year}) ` +
        `at index ${indexInTimeline} | placed: ${moviesPlaced}/${PLACEMENTS_TO_WIN} | ` +
        `hand: ${newHand.length} | deck remaining: ${newDeck.length} | combo: ${combo}`
      );

      if (newDeck.length === 0 && moviesPlaced < PLACEMENTS_TO_WIN) {
        console.warn(
          `[Timeline Cinema] ⚠️  Deck exhausted at placement ${moviesPlaced}/${PLACEMENTS_TO_WIN}. ` +
          `Hand size: ${newHand.length}. This should not happen with a 20-card pick.`
        );
      }

      setState(prev => ({
        ...prev!,
        timeline: newTimeline,
        hand: newHand,
        deck: newDeck,
        moviesPlaced,
        combo,
        maxCombo,
        round: prev!.round + 1,
        phase: moviesPlaced === PLACEMENTS_TO_WIN ? 'won' : 'playing',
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
   * Removes the broken card and refills hand to HAND_SIZE from the deck.
   */
  const replaceBrokenCard = useCallback((movieId: number) => {
    setState(prev => {
      if (!prev) return prev;
      const withoutBroken = prev.hand.filter(c => c.movie.id !== movieId);
      const { hand: newHand, deck: newDeck } = drawToFull(withoutBroken, prev.deck);
      console.warn(
        `[Timeline Cinema] Replaced broken-poster card id=${movieId} | ` +
        `hand: ${newHand.length} | deck remaining: ${newDeck.length}`
      );
      return { ...prev, hand: newHand, deck: newDeck };
    });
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
