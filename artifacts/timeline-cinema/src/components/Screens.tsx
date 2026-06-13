import React from 'react';
import { GameState } from '../hooks/useGameState';
import { Button } from './ui/button';
import { Share2, RotateCcw } from 'lucide-react';

export const VictoryScreen = ({ state, onReplay }: { state: GameState; onReplay: () => void }) => {
  const handleShare = () => {
    const text = `🎬 Timeline Cinema #${state.dailyNumber}\n🏆 Victoria\n❤️${state.lives === 2 ? '❤️' : '🤍'}\n🔥 ×${state.maxCombo}\n🍿 Vistas: 10/10`;
    navigator.clipboard.writeText(text);
    alert('Copiado al portapapeles!');
  };

  return (
    <div className="fixed inset-0 bg-background/95 backdrop-blur z-50 flex items-center justify-center p-4 text-center">
      <div className="max-w-md w-full bg-card border border-border p-8 rounded-xl shadow-2xl">
        <h1 className="text-4xl font-serif font-bold text-primary mb-2">🏆 VICTORIA</h1>
        <p className="text-muted-foreground mb-6">Timeline Cinema #{state.dailyNumber}</p>
        
        <div className="flex justify-center gap-4 mb-8">
          <div className="bg-background px-4 py-2 rounded-lg border border-border">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Vidas</p>
            <p className="text-xl">{state.lives === 2 ? '❤️❤️' : '❤️🤍'}</p>
          </div>
          <div className="bg-background px-4 py-2 rounded-lg border border-border">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">Max Combo</p>
            <p className="text-xl font-bold text-primary">🔥 {state.maxCombo}</p>
          </div>
        </div>

        <div className="space-y-4 mb-8">
          <Button onClick={handleShare} className="w-full font-bold" size="lg">
            <Share2 className="mr-2 w-5 h-5" /> Guardar y Compartir
          </Button>
          <Button variant="outline" onClick={onReplay} className="w-full">
            <RotateCcw className="mr-2 w-4 h-4" /> Jugar de nuevo
          </Button>
        </div>
      </div>
    </div>
  );
};

export const GameOverScreen = ({ state, onReplay }: { state: GameState; onReplay: () => void }) => {
  return (
    <div className="fixed inset-0 bg-background/95 backdrop-blur z-50 flex items-center justify-center p-4 text-center">
      <div className="max-w-md w-full bg-card border border-destructive/50 p-8 rounded-xl shadow-2xl shadow-destructive/20">
        <h1 className="text-4xl font-serif font-bold text-destructive mb-2">💀 FIN DEL JUEGO</h1>
        <p className="text-muted-foreground mb-6">Timeline Cinema #{state.dailyNumber}</p>
        
        <p className="text-xl mb-8">Películas colocadas: <span className="text-primary font-bold">{state.moviesPlaced}/10</span></p>

        <Button onClick={onReplay} className="w-full font-bold bg-primary text-primary-foreground hover:bg-primary/90" size="lg">
          <RotateCcw className="mr-2 w-5 h-5" /> Jugar de nuevo
        </Button>
      </div>
    </div>
  );
};
