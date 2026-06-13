import { Router, type IRouter } from "express";
import { logger } from "../lib/logger";

const router: IRouter = Router();

// ─── TMDB config ─────────────────────────────────────────────────────────────
const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_TOKEN = process.env.TMDB_API_KEY ?? "";

// Filters applied to every TMDB discover query
const FILTER = {
  minVoteCount: 5000,
  minRating: 4.0,
  minYear: 1920,
  maxYear: 2024,
  // Only movies whose poster can actually be fetched
  requirePoster: true,
};

// ─── Simple in-process cache ──────────────────────────────────────────────────
// Refreshed at most once per day; keyed by ISO date string (YYYY-MM-DD).
interface CacheEntry {
  date: string;         // ISO date the cache was populated
  movies: TmdbMovie[];  // filtered list
}

interface TmdbMovie {
  id: number;
  title: string;
  year: number;
  posterPath: string;   // just the TMDB path, e.g. "/abc.jpg"
  voteCount: number;
  rating: number;
  popularity: number;
}

interface TmdbDiscoverResult {
  id: number;
  title: string;
  release_date: string;
  poster_path: string | null;
  vote_count: number;
  vote_average: number;
  popularity: number;
}

let cache: CacheEntry | null = null;

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

// ─── Curated anchor movie IDs ─────────────────────────────────────────────────
// The very first card placed on the timeline must be a globally famous film.
// This list is intentionally small and conservative.
const ANCHOR_TMDB_IDS = new Set([
  597,    // Titanic
  19995,  // Avatar
  11,     // Star Wars: A New Hope
  1891,   // The Empire Strikes Back
  858,    // Jurassic Park
  278,    // The Shawshank Redemption
  238,    // The Godfather
  155,    // The Dark Knight
  603,    // The Matrix
  13,     // Forrest Gump
  680,    // Pulp Fiction
  424,    // Schindler's List
  120,    // LOTR: Fellowship
  122,    // LOTR: Return of the King
  862,    // Toy Story
  129,    // Spirited Away
  27205,  // Inception
  157336, // Interstellar
  299534, // Avengers: Endgame
  496243, // Parasite
]);

// ─── Fetch one page of TMDB discover results ─────────────────────────────────
async function fetchTmdbPage(page: number): Promise<TmdbDiscoverResult[]> {
  const params = new URLSearchParams({
    sort_by: "vote_count.desc",
    "vote_count.gte": String(FILTER.minVoteCount),
    "vote_average.gte": String(FILTER.minRating),
    "primary_release_date.gte": `${FILTER.minYear}-01-01`,
    "primary_release_date.lte": `${FILTER.maxYear}-12-31`,
    page: String(page),
  });

  const res = await fetch(`${TMDB_BASE}/discover/movie?${params}`, {
    headers: {
      Authorization: `Bearer ${TMDB_TOKEN}`,
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    throw new Error(`TMDB discover page ${page} failed: ${res.status} ${res.statusText}`);
  }

  const json = (await res.json()) as { results: TmdbDiscoverResult[]; total_pages: number };
  return json.results;
}

// ─── Build the full movie list (fetch 10 pages = up to 200 movies) ────────────
async function buildMovieList(): Promise<TmdbMovie[]> {
  const PAGE_COUNT = 10; // 10 pages × 20 results = 200 candidates
  const pages = await Promise.all(
    Array.from({ length: PAGE_COUNT }, (_, i) => fetchTmdbPage(i + 1))
  );

  const seen = new Set<number>();
  const movies: TmdbMovie[] = [];

  for (const page of pages) {
    for (const m of page) {
      if (seen.has(m.id)) continue;
      seen.add(m.id);

      // Skip movies missing a poster
      if (!m.poster_path) continue;

      const year = parseInt(m.release_date?.slice(0, 4) ?? "0", 10);
      if (year < FILTER.minYear || year > FILTER.maxYear) continue;

      movies.push({
        id: m.id,
        title: m.title,
        year,
        posterPath: m.poster_path,
        voteCount: m.vote_count,
        rating: m.vote_average,
        popularity: m.popularity,
      });
    }
  }

  logger.info({ count: movies.length }, "TMDB movie list built");
  return movies;
}

// ─── Routes ───────────────────────────────────────────────────────────────────

/**
 * GET /api/movies
 * Returns the filtered movie list (no API key exposed to the client).
 * Response shape: { source: "tmdb"|"unavailable", movies: TmdbMovie[], anchorIds: number[] }
 */
router.get("/movies", async (req, res): Promise<void> => {
  if (!TMDB_TOKEN) {
    req.log.warn("TMDB_API_KEY not configured");
    res.status(503).json({ error: "TMDB not configured" });
    return;
  }

  const today = todayIso();

  // Return cached list if it's still from today
  if (cache && cache.date === today) {
    req.log.info({ count: cache.movies.length }, "Serving movies from cache");
    res.json({ source: "tmdb", movies: cache.movies, anchorIds: [...ANCHOR_TMDB_IDS] });
    return;
  }

  try {
    const movies = await buildMovieList();
    cache = { date: today, movies };
    res.json({ source: "tmdb", movies, anchorIds: [...ANCHOR_TMDB_IDS] });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch movies from TMDB");
    res.status(502).json({ error: "Failed to fetch from TMDB" });
  }
});

export default router;
