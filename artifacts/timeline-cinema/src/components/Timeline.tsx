import React, { useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Movie } from '../data/movies';

export const Timeline = ({ 
  timeline, 
  hasSelectedCard, 
  onPlace,
  showYears
}: { 
  timeline: Movie[]; 
  hasSelectedCard: boolean;
  onPlace: (index: number) => void;
  showYears: boolean;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollLeft = containerRef.current.scrollWidth;
    }
  }, [timeline.length]);

  return (
    <div className="w-full overflow-x-auto py-8 px-4 flex items-center film-strip" ref={containerRef}>
      <div className="flex items-center mx-auto min-w-max">
        <DropZone active={hasSelectedCard} onClick={() => onPlace(0)} />
        
        {timeline.map((movie, idx) => (
          <React.Fragment key={movie.id}>
            <motion.div
              layout
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="relative w-32 sm:w-40 aspect-[2/3] rounded border-2 border-border overflow-hidden mx-2 flex-shrink-0 bg-card"
            >
              <img 
                src={`https://image.tmdb.org/t/p/w342${movie.posterPath}`}
                alt={movie.titleEs}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col justify-end p-3">
                <p className="text-xs sm:text-sm font-semibold text-white leading-tight mb-1">{movie.titleEs}</p>
                {showYears && (
                  <p className="text-primary font-bold font-serif text-lg">{movie.year}</p>
                )}
              </div>
            </motion.div>
            <DropZone active={hasSelectedCard} onClick={() => onPlace(idx + 1)} />
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

const DropZone = ({ active, onClick }: { active: boolean; onClick: () => void }) => (
  <div 
    onClick={active ? onClick : undefined}
    className={`w-12 h-40 flex items-center justify-center flex-shrink-0 transition-all ${
      active ? 'cursor-pointer hover:scale-110' : 'opacity-0 pointer-events-none'
    }`}
  >
    <div className={`w-1 h-full border-r-2 border-dashed ${active ? 'border-primary/50 hover:border-primary shadow-[0_0_15px_rgba(212,160,23,0.5)]' : 'border-transparent'}`} />
  </div>
);
