import React, { useState } from 'react';
import { GameState } from '../hooks/useGameState';
import { Movie } from '../data/movies';
import { Button } from './ui/button';
import { Share2, RotateCcw } from 'lucide-react';

// ─── Movie checkbox row ───────────────────────────────────────────────────────
const MovieCheckbox = ({
  movie,
  checked,
  onChange,
}: {
  movie: Movie;
  checked: boolean;
  onChange: (id: number) => void;
}) => (
  <label
    className="flex items-center gap-3 cursor-pointer rounded-lg px-3 py-2 hover:bg-background transition-colors"
    onClick={() => onChange(movie.id)}
  >
    <div
      className={`w-5 h-5 flex-shrink-0 rounded border-2 flex items-center justify-center transition-colors ${
        checked ? 'bg-primary border-primary' : 'border-muted-foreground/50'
      }`}
    >
      {checked && <span className="text-primary-foreground text-xs font-bold">✓</span>}
    </div>
    <span className="text-sm text-foreground leading-tight">{movie.title}</span>
    <span className="ml-auto text-xs text-muted-foreground flex-shrink-0">{movie.year}</span>
  </label>
);

// ─── Victory screen ───────────────────────────────────────────────────────────
export const VictoryScreen = ({
  state,
  streak,
  onReplay,
}: {
  state: GameState;
  streak: number;
  onReplay: () => void;
}) => {
  const [step, setStep] = useState<'stats' | 'watched'>('stats');
  const [watched, setWatched] = useState<Set<number>>(new Set());
  const [watchedSubmitted, setWatchedSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  const toggleWatched = (id: number) => {
    setWatched(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const watchedCount = watched.size;

  // handleShare reads watched.size directly — never from derived state —
  // because setWatchedSubmitted() is async and would still be false at call time.
  const handleShare = () => {
    const count = watched.size;
    const seenLabel = `Movies seen: ${count}/10`;
    const streakLabel = streak > 1 ? `⭐ ${streak}-day streak` : null;

    const livesEmoji = state.lives >= 2 ? '❤️' : '💔';
    const lines = [
      `🎬 Timeline Cinema`,
      `📅 ${state.dailyDate}`,
      `🏆 Victory`,
      livesEmoji,
      `🔥 ×${state.maxCombo}`,
      ...(streakLabel ? [streakLabel] : []),
      `🍿 ${seenLabel}`,
    ];
    const text = lines.join('\n');

    setWatchedSubmitted(true);
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="fixed inset-0 bg-background/95 backdrop-blur z-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-card border border-border rounded-xl shadow-2xl overflow-hidden">

        {/* ── Stats step ── */}
        {step === 'stats' && (
          <div className="p-8 text-center">
            <h1 className="text-4xl font-serif font-bold text-primary mb-2">🏆 VICTORY</h1>
            <p className="text-muted-foreground mb-6">{state.dailyDate}</p>

            <div className="flex justify-center gap-3 mb-8 flex-wrap">
              <div className="bg-background px-4 py-2 rounded-lg border border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Lives</p>
                <p className="text-xl">{state.lives >= 2 ? '❤️' : '💔'}</p>
              </div>
              <div className="bg-background px-4 py-2 rounded-lg border border-border">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">Max Combo</p>
                <p className="text-xl font-bold text-primary">🔥 {state.maxCombo}</p>
              </div>
              {streak > 0 && (
                <div className="bg-background px-4 py-2 rounded-lg border border-border">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Streak</p>
                  <p className="text-xl font-bold text-primary">
                    ⭐ {streak} {streak === 1 ? 'day' : 'days'}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <Button onClick={() => setStep('watched')} className="w-full font-bold" size="lg">
                🍿 How many did you watch?
              </Button>
              <Button variant="outline" onClick={onReplay} className="w-full">
                <RotateCcw className="mr-2 w-4 h-4" /> Play Again
              </Button>
            </div>
          </div>
        )}

        {/* ── Movies watched step ── */}
        {step === 'watched' && (
          <div className="flex flex-col max-h-[90vh]">
            <div className="p-6 pb-3 text-center border-b border-border flex-shrink-0">
              <h2 className="text-xl font-serif font-bold text-primary">How many of these movies have you seen?</h2>
              <p className="text-sm text-muted-foreground mt-1">Select all that apply</p>
            </div>

            <div className="overflow-y-auto flex-1 p-3">
              {state.gameMovies.map(movie => (
                <MovieCheckbox
                  key={movie.id}
                  movie={movie}
                  checked={watched.has(movie.id)}
                  onChange={toggleWatched}
                />
              ))}
            </div>

            <div className="p-4 border-t border-border space-y-3 flex-shrink-0 bg-card">
              <div className="text-center text-sm font-medium text-foreground">
                {watchedCount} / 10 selected
              </div>
              <Button
                onClick={handleShare}
                className="w-full font-bold"
                size="lg"
              >
                <Share2 className="mr-2 w-5 h-5" />
                {copied ? 'Copied!' : 'Save & Share'}
              </Button>
              <Button variant="ghost" onClick={onReplay} className="w-full text-muted-foreground">
                <RotateCcw className="mr-2 w-4 h-4" /> Play Again
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Game over screen ─────────────────────────────────────────────────────────
export const GameOverScreen = ({ state, onReplay }: { state: GameState; onReplay: () => void }) => {
  return (
    <div className="fixed inset-0 bg-background/95 backdrop-blur z-50 flex items-center justify-center p-4 text-center">
      <div className="max-w-md w-full bg-card border border-destructive/50 p-8 rounded-xl shadow-2xl shadow-destructive/20">
        <h1 className="text-4xl font-serif font-bold text-destructive mb-2">💀 GAME OVER</h1>
        <p className="text-muted-foreground mb-6">{state.dailyDate}</p>

        <p className="text-xl mb-8">Movies placed: <span className="text-primary font-bold">{state.moviesPlaced}/10</span></p>

        <Button onClick={onReplay} className="w-full font-bold bg-primary text-primary-foreground hover:bg-primary/90" size="lg">
          <RotateCcw className="mr-2 w-5 h-5" /> Play Again
        </Button>
      </div>
    </div>
  );
};
