import { useState, useEffect, useCallback } from 'react';
import { movies, Movie } from '../data/movies';

export interface HandCard {
  movie: Movie;
  revealed: boolean;
  roundDrawn: number;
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

function lcg(seed: number) {
  return function() {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export function useGameState() {
  const [state, setState] = useState<GameState | null>(null);
  const [selectedCard, setSelectedCard] = useState<HandCard | null>(null);
  const [isWrongAnswer, setIsWrongAnswer] = useState(false);

  const initGame = useCallback(() => {
    const now = new Date();
    const dailyNumber = Math.floor((now.getTime() - new Date('2024-01-01').getTime()) / 86400000);
    const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
    const random = lcg(seed);

    let shuffled = [...movies].sort((a, b) => random() - 0.5).slice(0, 11);
    
    const timeline = [shuffled[0]];
    const hand: HandCard[] = shuffled.slice(1, 4).map(movie => ({
      movie,
      revealed: false,
      roundDrawn: 1
    }));
    const deck = shuffled.slice(4);

    setState({
      phase: 'playing',
      lives: 2,
      combo: 0,
      maxCombo: 0,
      timeline,
      hand,
      deck,
      moviesPlaced: 0,
      round: 1,
      dailyNumber
    });
    setSelectedCard(null);
  }, []);

  useEffect(() => {
    initGame();
  }, [initGame]);

  const placeMovie = (indexInTimeline: number) => {
    if (!state || !selectedCard || state.phase !== 'playing') return;

    const movie = selectedCard.movie;
    let isCorrect = true;

    if (indexInTimeline > 0) {
      if (movie.year < state.timeline[indexInTimeline - 1].year) isCorrect = false;
    }
    if (indexInTimeline < state.timeline.length) {
      if (movie.year > state.timeline[indexInTimeline].year) isCorrect = false;
    }

    if (isCorrect) {
      const newTimeline = [...state.timeline];
      newTimeline.splice(indexInTimeline, 0, movie);
      
      const newHand = state.hand.filter(c => c.movie.id !== movie.id).map(c => {
        if (c.roundDrawn < state.round) return { ...c, revealed: true };
        return c;
      });

      let newDeck = [...state.deck];
      if (newDeck.length > 0) {
        newHand.push({ movie: newDeck[0], revealed: false, roundDrawn: state.round + 1 });
        newDeck.shift();
      }

      const moviesPlaced = state.moviesPlaced + 1;
      const combo = state.combo + 1;
      const maxCombo = Math.max(state.maxCombo, combo);

      setState(prev => ({
        ...prev!,
        timeline: newTimeline,
        hand: newHand,
        deck: newDeck,
        moviesPlaced,
        combo,
        maxCombo,
        round: prev!.round + 1,
        phase: moviesPlaced === 10 ? 'won' : 'playing'
      }));
      setSelectedCard(null);
    } else {
      setIsWrongAnswer(true);
      setTimeout(() => setIsWrongAnswer(false), 400);

      const lives = state.lives - 1;
      setState(prev => ({
        ...prev!,
        lives,
        combo: 0,
        phase: lives === 0 ? 'lost' : 'playing'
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
    initGame
  };
}
