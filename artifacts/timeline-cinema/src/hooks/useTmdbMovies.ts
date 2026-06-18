import { useState, useEffect } from 'react';
import { movies as fallbackMovies, Movie } from '../data/movies';

interface ApiMovie {
  id: number;
  title: string;
  year: number;
  posterPath: string;
  voteCount: number;
  rating: number;
  popularity: number;
}

interface ApiResponse {
  source: 'tmdb' | 'unavailable';
  movies: ApiMovie[];
  anchorIds: number[];
}

export interface MoviePool {
  movies: Movie[];
  anchorIds: Set<number>;
  source: 'tmdb' | 'fallback';
}

let sessionCache: MoviePool | null = null;

function isValidPosterPath(path: string): boolean {
  return (
    typeof path === 'string' &&
    path.length > 5 &&
    path.startsWith('/') &&
    !path.includes('/assets/') &&
    (path.endsWith('.jpg') || path.endsWith('.png'))
  );
}

function toMovie(m: ApiMovie): Movie | null {
  if (!isValidPosterPath(m.posterPath)) return null;
  return {
    id: m.id,
    title: m.title,
    titleEs: m.title,
    year: m.year,
    posterPath: m.posterPath,
    voteCount: m.voteCount,
    rating: m.rating,
    popularity: m.popularity,
    // TMDB movies have no local genre/franchise tags.
    // isAnchorEligible is derived from popularity + rating as a proxy.
    genres: [],
    isAnchorEligible: m.popularity > 100 && m.rating >= 7.5,
  };
}

export function useTmdbMovies(): { pool: MoviePool | null; loading: boolean } {
  const [pool, setPool] = useState<MoviePool | null>(sessionCache);
  const [loading, setLoading] = useState(sessionCache === null);

  useEffect(() => {
    if (sessionCache !== null) {
      setPool(sessionCache);
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function load() {
      try {
        const res = await fetch('/api/movies', {
          signal: AbortSignal.timeout(8000),
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data: ApiResponse = await res.json();

        const validMovies = data.movies
          .map(toMovie)
          .filter((m): m is Movie => m !== null);

        if (validMovies.length < 20) {
          throw new Error(`Only ${validMovies.length} valid TMDB movies, using fallback`);
        }

        const result: MoviePool = {
          movies: validMovies,
          anchorIds: new Set(data.anchorIds),
          source: 'tmdb',
        };

        sessionCache = result;
        if (!cancelled) {
          setPool(result);
          setLoading(false);
          console.log(`[Timeline Cinema] TMDB pool loaded: ${validMovies.length} movies`);
        }
      } catch (err) {
        console.warn('[Timeline Cinema] TMDB fetch failed, using local fallback:', err);

        // Derive anchor IDs from isAnchorEligible flag on the local movie database.
        // This keeps anchor selection in sync with the curated tag in movies.ts.
        const anchorIds = new Set(
          fallbackMovies
            .filter(m => m.isAnchorEligible === true)
            .map(m => m.id)
        );

        const result: MoviePool = {
          movies: fallbackMovies,
          anchorIds,
          source: 'fallback',
        };

        sessionCache = result;
        if (!cancelled) {
          setPool(result);
          setLoading(false);
        }
      }
    }

    load();
    return () => { cancelled = true; };
  }, []);

  return { pool, loading };
}
