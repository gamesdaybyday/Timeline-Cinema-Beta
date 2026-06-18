import { useEffect } from 'react';
import { useGameState } from '../hooks/useGameState';
import { useTmdbMovies } from '../hooks/useTmdbMovies';
import { useStreak } from '../hooks/useStreak';
import { Timeline } from './Timeline';
import { ParticleBackground, WrongAnswerFlash, LivesDisplay, ComboDisplay, MovieCard } from './shared';
import { VictoryScreen, GameOverScreen } from './Screens';

export default function GameScreen() {
  const { pool, loading } = useTmdbMovies();
  const { state, selectedCard, setSelectedCard, placeMovie, replaceBrokenCard, isWrongAnswer, initGame } = useGameState(pool);
  const { streak, recordWin } = useStreak();

  // Start the game as soon as the movie pool is available
  useEffect(() => {
    if (pool !== null && state === null) {
      initGame(pool);
    }
  }, [pool, state, initGame]);

  // Record a win the moment the game transitions to 'won'
  useEffect(() => {
    if (state?.phase === 'won') {
      recordWin();
    }
  }, [state?.phase, recordWin]);

  if (loading || !state) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center gap-4">
        <ParticleBackground />
        <div className="z-10 flex flex-col items-center gap-3">
          <h1 className="text-3xl font-serif font-bold text-primary tracking-wide">TIMELINE CINEMA</h1>
          <div className="flex gap-1.5">
            {[0, 1, 2].map(i => (
              <div
                key={i}
                className="w-2 h-2 rounded-full bg-primary/60 animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </div>
          <p className="text-sm text-muted-foreground">Loading movies...</p>
        </div>
      </div>
    );
  }

  if (state.phase === 'error') {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center gap-4 p-8 text-center">
        <ParticleBackground />
        <div className="z-10 flex flex-col items-center gap-4 max-w-sm">
          <h1 className="text-3xl font-serif font-bold text-primary tracking-wide">TIMELINE CINEMA</h1>
          <p className="text-muted-foreground">
            {state.errorMessage ?? 'Not enough movies loaded. Please refresh the challenge.'}
          </p>
          <button
            onClick={() => pool && initGame(pool)}
            className="mt-2 px-6 py-2 rounded-md bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground overflow-hidden flex flex-col font-sans">
      <ParticleBackground />
      <WrongAnswerFlash active={isWrongAnswer} />

      <header className="w-full p-4 flex items-center justify-between z-10 relative bg-gradient-to-b from-background to-transparent">
        <div>
          <h1 className="text-2xl font-serif font-bold text-primary tracking-wide">TIMELINE CINEMA</h1>
          <div className="flex items-center gap-2">
            <p className="text-sm text-muted-foreground">{state.dailyDate}</p>
            {state.movieSource === 'fallback' && (
              <span className="text-[10px] text-muted-foreground/50 border border-muted-foreground/20 rounded px-1">
                offline
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <LivesDisplay lives={state.lives} />
          <div className="flex items-center gap-2">
            {streak > 0 && (
              <span className="text-xs text-muted-foreground font-medium">
                ⭐ {streak}-day streak
              </span>
            )}
            <ComboDisplay combo={state.combo} />
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col z-10 relative">
        <div className="flex-1 flex flex-col justify-center">
          <div className="text-center mb-4">
            <h2 className="text-lg font-medium text-foreground/80">
              {state.moviesPlaced < 10 ? `Placed: ${state.moviesPlaced}/10` : 'Completed!'}
            </h2>
            <p className="text-sm text-primary animate-pulse">
              {selectedCard
                ? 'Where does this movie go? Tap the dotted line.'
                : 'Select a movie from your hand.'}
            </p>
          </div>

          <Timeline
            timeline={state.timeline}
            hasSelectedCard={!!selectedCard}
            onPlace={placeMovie}
            showYears={state.timeline.length > 1}
          />
        </div>

        <div className="h-48 sm:h-56 bg-card border-t border-border flex items-center justify-center gap-4 px-4">
          {state.hand.map(card => (
            <MovieCard
              key={card.movie.id}
              card={card}
              isSelected={selectedCard?.movie.id === card.movie.id}
              onSelect={() =>
                setSelectedCard(selectedCard?.movie.id === card.movie.id ? null : card)
              }
              onPosterError={replaceBrokenCard}
            />
          ))}
        </div>
      </main>

      {state.phase === 'won' && (
        <VictoryScreen state={state} streak={streak} onReplay={() => pool && initGame(pool)} />
      )}
      {state.phase === 'lost' && (
        <GameOverScreen state={state} onReplay={() => pool && initGame(pool)} />
      )}
    </div>
  );
}
