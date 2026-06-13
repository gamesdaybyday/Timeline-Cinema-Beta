import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, HeartCrack, Share2, RotateCcw } from 'lucide-react';
import { Movie, HandCard, GameState } from '../hooks/useGameState';

export const ParticleBackground = () => {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#d4a01710,transparent_50%)]" />
      {[...Array(20)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 bg-primary/20 rounded-full"
          initial={{ 
            x: Math.random() * window.innerWidth, 
            y: window.innerHeight + Math.random() * 100 
          }}
          animate={{
            y: -100,
            x: `calc(${Math.random() * 100}vw)`,
            opacity: [0, 0.3, 0]
          }}
          transition={{
            duration: 10 + Math.random() * 20,
            repeat: Infinity,
            ease: "linear",
            delay: Math.random() * 10
          }}
        />
      ))}
    </div>
  );
};

export const WrongAnswerFlash = ({ active }: { active: boolean }) => (
  <AnimatePresence>
    {active && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.2 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-destructive pointer-events-none z-50"
      />
    )}
  </AnimatePresence>
);

export const LivesDisplay = ({ lives }: { lives: number }) => (
  <div className="flex gap-2">
    {[0, 1].map(i => (
      i < lives ? 
        <Heart key={i} className="text-destructive fill-destructive w-6 h-6" /> : 
        <HeartCrack key={i} className="text-muted-foreground w-6 h-6" />
    ))}
  </div>
);

export const ComboDisplay = ({ combo }: { combo: number }) => (
  <AnimatePresence mode="popLayout">
    {combo > 1 && (
      <motion.div
        key={combo}
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.5, opacity: 0 }}
        className="text-primary font-bold text-xl flex items-center gap-1"
      >
        🔥 ×{combo}
      </motion.div>
    )}
  </AnimatePresence>
);

export const MovieCard = ({ 
  card, 
  isSelected, 
  onSelect 
}: { 
  card: HandCard; 
  isSelected: boolean; 
  onSelect: () => void 
}) => {
  return (
    <motion.div
      onClick={onSelect}
      whileHover={{ y: -5 }}
      whileTap={{ scale: 0.95 }}
      className={`relative w-24 sm:w-32 aspect-[2/3] rounded-md overflow-hidden cursor-pointer border-2 transition-colors ${
        isSelected ? 'border-primary ring-2 ring-primary ring-offset-2 ring-offset-background' : 'border-border'
      }`}
    >
      <img 
        src={`https://image.tmdb.org/t/p/w342${card.movie.posterPath}`}
        alt={card.movie.titleEs}
        className={`w-full h-full object-cover ${!card.revealed ? 'pixelated-poster' : 'poster-revealed'}`}
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-2">
        <p className="text-[10px] sm:text-xs text-white font-medium truncate">{card.movie.titleEs}</p>
      </div>
    </motion.div>
  );
};
