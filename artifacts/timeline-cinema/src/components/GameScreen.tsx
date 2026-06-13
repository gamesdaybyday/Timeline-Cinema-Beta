import React from 'react';
import { useGameState } from '../hooks/useGameState';
import { Timeline } from './Timeline';
import { ParticleBackground, WrongAnswerFlash, LivesDisplay, ComboDisplay, MovieCard } from './shared';
import { VictoryScreen, GameOverScreen } from './Screens';

export default function GameScreen() {
  const { state, selectedCard, setSelectedCard, placeMovie, isWrongAnswer, initGame } = useGameState();

  if (!state) return <div className="min-h-screen bg-background text-foreground flex items-center justify-center">Cargando...</div>;

  return (
    <div className="min-h-screen bg-background text-foreground overflow-hidden flex flex-col font-sans">
      <ParticleBackground />
      <WrongAnswerFlash active={isWrongAnswer} />

      <header className="w-full p-4 flex items-center justify-between z-10 relative bg-gradient-to-b from-background to-transparent">
        <div>
          <h1 className="text-2xl font-serif font-bold text-primary tracking-wide">TIMELINE CINEMA</h1>
          <p className="text-sm text-muted-foreground">#{state.dailyNumber}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <LivesDisplay lives={state.lives} />
          <ComboDisplay combo={state.combo} />
        </div>
      </header>

      <main className="flex-1 flex flex-col z-10 relative">
        <div className="flex-1 flex flex-col justify-center">
          <div className="text-center mb-4">
            <h2 className="text-lg font-medium text-foreground/80">
              {state.moviesPlaced < 10 ? `Colocadas: ${state.moviesPlaced}/10` : '¡Completado!'}
            </h2>
            <p className="text-sm text-primary animate-pulse">
              {selectedCard ? '¿Dónde va esta película? Toca la línea punteada.' : 'Selecciona una película de tu mano.'}
            </p>
          </div>
          
          <Timeline 
            timeline={state.timeline} 
            hasSelectedCard={!!selectedCard} 
            onPlace={placeMovie}
            showYears={state.timeline.length > 1}
          />
        </div>

        <div className="h-48 sm:h-56 bg-card border-t border-border flex items-center justify-center gap-4 px-4 pb-safe">
          {state.hand.map(card => (
            <MovieCard 
              key={card.movie.id}
              card={card}
              isSelected={selectedCard?.movie.id === card.movie.id}
              onSelect={() => setSelectedCard(selectedCard?.movie.id === card.movie.id ? null : card)}
            />
          ))}
        </div>
      </main>

      {state.phase === 'won' && <VictoryScreen state={state} onReplay={initGame} />}
      {state.phase === 'lost' && <GameOverScreen state={state} onReplay={initGame} />}
    </div>
  );
}
