import { useState, useEffect, useCallback } from 'react';
import { movies, Movie } from '../data/movies';

export interface HandCard {
  movie: Movie;
  /**
   * isPixelated = true  → poster is blurred/pixelated (card was just drawn this turn)
   * isPixelated = false → poster is fully visible (card survived at least one full turn)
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
}

// Simple LCG random number generator seeded by the date
function lcg(seed: number) {
  let s = seed;
  return function () {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    // Ensure positive result
    return (s >>> 0) / 4294967296;
  };
}

/**
 * After any player turn (correct or wrong placement), ALL cards that were
 * already in hand BEFORE the turn become fully revealed (isPixelated = false).
 * Only the freshly drawn replacement card starts as pixelated.
 */
function revealSurvivingCards(hand: HandCard[]): HandCard[] {
  return hand.map(c => ({ ...c, isPixelated: false }));
}

export function useGameState() {
  const [state, setState] = useState<GameState | null>(null);
  const [selectedCard, setSelectedCard] = useState<HandCard | null>(null);
  const [isWrongAnswer, setIsWrongAnswer] = useState(false);

  const initGame = useCallback(() => {
    const now = new Date();
    // Daily challenge number: days since the game's epoch (2024-01-01)
    const epoch = new Date('2024-01-01').getTime();
    const dailyNumber = Math.floor((now.getTime() - epoch) / 86400000) + 1;

    // Seed: unique per calendar day
    const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
    const random = lcg(seed);

    // Shuffle the filtered movie list and pick 11 (1 anchor + 10 to place)
    const shuffled = [...movies]
      .sort(() => random() - 0.5)
      .slice(0, 11);

    const anchorMovie = shuffled[0];
    // Initial 3 hand cards are pixelated (freshly drawn)
    const hand: HandCard[] = shuffled.slice(1, 4).map(movie => ({
      movie,
      isPixelated: true,
    }));
    const deck = shuffled.slice(4);

    console.log(
      `[Timeline Cinema] Game init — deck size: ${deck.length}, hand: ${hand.length}, ` +
      `anchor: "${anchorMovie.titleEs}" (${anchorMovie.year}), daily #${dailyNumber}`
    );

    setState({
      phase: 'playing',
      lives: 2,
      combo: 0,
      maxCombo: 0,
      timeline: [anchorMovie],
      hand,
      deck,
      moviesPlaced: 0,
      round: 1,
      dailyNumber,
    });
    setSelectedCard(null);
  }, []);

  useEffect(() => {
    initGame();
  }, [initGame]);

  const placeMovie = (indexInTimeline: number) => {
    if (!state || !selectedCard || state.phase !== 'playing') return;

    const movie = selectedCard.movie;
    const { timeline } = state;

    // Check whether the insertion point is chronologically valid
    let isCorrect = true;
    if (indexInTimeline > 0 && movie.year < timeline[indexInTimeline - 1].year) {
      isCorrect = false;
    }
    if (indexInTimeline < timeline.length && movie.year > timeline[indexInTimeline].year) {
      isCorrect = false;
    }

    if (isCorrect) {
      // Insert movie into timeline at chosen position
      const newTimeline = [...timeline];
      newTimeline.splice(indexInTimeline, 0, movie);

      // All surviving hand cards become revealed (they lived through this round)
      const survivingHand = revealSurvivingCards(
        state.hand.filter(c => c.movie.id !== movie.id)
      );

      // Draw the next card from deck (always starts pixelated)
      const newDeck = [...state.deck];
      if (newDeck.length > 0) {
        survivingHand.push({ movie: newDeck.shift()!, isPixelated: true });
      }

      const moviesPlaced = state.moviesPlaced + 1;
      const combo = state.combo + 1;
      const maxCombo = Math.max(state.maxCombo, combo);

      console.log(
        `[Timeline Cinema] ✓ Correct! "${movie.titleEs}" (${movie.year}) at index ${indexInTimeline}. ` +
        `Placed: ${moviesPlaced}/10 | Combo: ${combo} | Hand pixelated: ${survivingHand.filter(c => c.isPixelated).length}`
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
      // Wrong answer: flash red, lose a life
      setIsWrongAnswer(true);
      setTimeout(() => setIsWrongAnswer(false), 400);

      const lives = state.lives - 1;

      // Surviving cards ALSO get revealed on wrong turns (the round still passed)
      const revealedHand = revealSurvivingCards(state.hand);

      console.log(
        `[Timeline Cinema] ✗ Wrong! "${movie.titleEs}" (${movie.year}) at index ${indexInTimeline}. ` +
        `Lives left: ${lives}`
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
  };

  return {
    state,
    selectedCard,
    setSelectedCard,
    placeMovie,
    isWrongAnswer,
    initGame,
  };
}
