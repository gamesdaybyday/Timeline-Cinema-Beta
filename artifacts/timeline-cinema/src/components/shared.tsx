import { motion, AnimatePresence } from 'framer-motion';
import { Heart, HeartCrack } from 'lucide-react';
import { HandCard } from '../hooks/useGameState';

// Poster base URL — publicly accessible TMDB image CDN (no API key required)
const POSTER_BASE = 'https://image.tmdb.org/t/p/w342';

export const ParticleBackground = () => {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#d4a01710,transparent_50%)]" />
      {[...Array(24)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-0.5 h-0.5 bg-primary/30 rounded-full"
          initial={{
            x: `${Math.random() * 100}vw`,
            y: '110vh',
            opacity: 0,
          }}
          animate={{
            y: '-10vh',
            opacity: [0, 0.25, 0.1, 0],
          }}
          transition={{
            duration: 12 + Math.random() * 18,
            repeat: Infinity,
            ease: 'linear',
            delay: Math.random() * 15,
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
        animate={{ opacity: 0.25 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 bg-destructive pointer-events-none z-50"
      />
    )}
  </AnimatePresence>
);

export const LivesDisplay = ({ lives }: { lives: number }) => (
  <div className="flex gap-2" data-testid="lives-display">
    {[0, 1].map(i =>
      i < lives
        ? <Heart key={i} className="text-destructive fill-destructive w-6 h-6" />
        : <HeartCrack key={i} className="text-muted-foreground w-6 h-6" />
    )}
  </div>
);

export const ComboDisplay = ({ combo }: { combo: number }) => (
  <AnimatePresence mode="popLayout">
    {combo > 1 && (
      <motion.div
        key={combo}
        initial={{ scale: 0.4, opacity: 0, y: 4 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.4, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 18 }}
        className="text-primary font-bold text-xl flex items-center gap-1"
        data-testid="combo-display"
      >
        🔥 ×{combo}
      </motion.div>
    )}
  </AnimatePresence>
);

/**
 * MovieCard — shown in the player's hand.
 *
 * isPixelated = true  → card was just drawn; poster is blurred to hide the year.
 * isPixelated = false → card survived one full round; poster is fully revealed.
 *
 * The reveal is NOT gradual — it snaps from pixelated to clear after one turn.
 */
export const MovieCard = ({
  card,
  isSelected,
  onSelect,
}: {
  card: HandCard;
  isSelected: boolean;
  onSelect: () => void;
}) => {
  const posterUrl = `${POSTER_BASE}${card.movie.posterPath}`;

  return (
    <motion.div
      onClick={onSelect}
      whileHover={{ y: -6, scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      data-testid={`hand-card-${card.movie.id}`}
      className={`relative w-24 sm:w-32 aspect-[2/3] rounded-md overflow-hidden cursor-pointer border-2 transition-colors flex-shrink-0 ${
        isSelected
          ? 'border-primary ring-2 ring-primary ring-offset-2 ring-offset-background shadow-[0_0_20px_rgba(212,160,23,0.4)]'
          : 'border-border hover:border-primary/50'
      }`}
    >
      {/* Poster — blurred when pixelated, sharp when revealed */}
      <img
        src={posterUrl}
        alt={card.movie.titleEs}
        className={`w-full h-full object-cover transition-all duration-300 ${
          card.isPixelated ? 'pixelated-poster' : 'poster-revealed'
        }`}
        onError={e => {
          // Hide broken images — only movies with valid posters enter the game
          (e.currentTarget as HTMLImageElement).style.display = 'none';
          console.warn(`[Timeline Cinema] Poster failed to load: ${posterUrl}`);
        }}
      />

      {/* Pixelation indicator badge */}
      {card.isPixelated && (
        <div className="absolute top-1 right-1 bg-black/70 text-primary text-[9px] font-bold px-1 rounded">
          ?
        </div>
      )}

      {/* Title overlay */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 to-transparent p-2">
        <p className="text-[10px] sm:text-xs text-white font-medium leading-tight">
          {card.movie.titleEs}
        </p>
      </div>
    </motion.div>
  );
};

/**
 * PosterImage — used for placed cards on the timeline.
 * Always shows the full clear poster. Hides itself on load error.
 */
export const PosterImage = ({ posterPath, alt }: { posterPath: string; alt: string }) => (
  <img
    src={`${POSTER_BASE}${posterPath}`}
    alt={alt}
    className="w-full h-full object-cover"
    onError={e => {
      (e.currentTarget as HTMLImageElement).style.display = 'none';
      console.warn(`[Timeline Cinema] Timeline poster failed to load: ${POSTER_BASE}${posterPath}`);
    }}
  />
);
