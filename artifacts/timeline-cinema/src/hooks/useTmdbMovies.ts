import { useState, useEffect } from 'react';
import { movies as fallbackMovies, Movie } from '../data/movies';

/**
 * Shape returned by GET /api/movies.
 * The server strips the API key — only safe fields reach the browser.
 */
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

// In-memory cache so the hook only fetches once per browser session
let sessionCache: MoviePool | null = null;

/**
 * Validates a TMDB poster path.
 * Must start with "/" and end with ".jpg" or ".png".
 * Must not contain "/assets/" (hallucinated prefix from fallback era).
 */
function isValidPosterPath(path: string): boolean {
  return (
    typeof path === 'string' &&
    path.length > 5 &&
    path.startsWith('/') &&
    !path.includes('/assets/') &&
    (path.endsWith('.jpg') || path.endsWith('.png'))
  );
}

/**
 * Convert an API movie to the internal Movie shape.
 * Returns null if the poster is invalid (movie should be excluded).
 */
function toMovie(m: ApiMovie): Movie | null {
  if (!isValidPosterPath(m.posterPath)) return null;
  return {
    id: m.id,
    title: m.title,
    // For live TMDB data we don't have a curated Spanish title,
    // so fall back to the English title. The existing fallback list
    // has proper titleEs values.
    titleEs: m.title,
    year: m.year,
    posterPath: m.posterPath,
    voteCount: m.voteCount,
    rating: m.rating,
    popularity: m.popularity,
  };
}

/**
 * Fetches the movie pool from the backend proxy.
 * Falls back to the hardcoded local list if the server is unreachable,
 * the API key is missing, or any other error occurs.
 *
 * Results are cached for the browser session so TMDB is not called
 * more than once per page load.
 */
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
          // Short timeout — fall back quickly if server is slow
          signal: AbortSignal.timeout(8000),
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data: ApiResponse = await res.json();

        // Filter out any movies with invalid posters
        const validMovies = data.movies
          .map(toMovie)
          .filter((m): m is Movie => m !== null);

        if (validMovies.length < 20) {
          // Too few movies to run a game — fall back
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
          console.log(
            `[Timeline Cinema] TMDB pool loaded: ${validMovies.length} movies`
          );
        }
      } catch (err) {
        console.warn('[Timeline Cinema] TMDB fetch failed, using local fallback:', err);

        // Build fallback pool — use the curated anchor IDs from the local list
        const anchorIds = new Set([
          597, 19995, 11, 1891, 858, 278, 238, 155, 603, 13,
          680, 424, 120, 122, 862, 129, 27205, 157336, 299534, 496243,
        ]);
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
