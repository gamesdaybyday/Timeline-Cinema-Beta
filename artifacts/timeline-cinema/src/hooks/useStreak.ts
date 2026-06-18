import { useState, useCallback } from 'react';

const STORAGE_KEY = 'timeline-cinema-streak';

interface StreakData {
  streak: number;
  lastWonDate: string; // "YYYY-MM-DD"
}

function dateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function todayStr(): string {
  return dateStr(new Date());
}

function yesterdayStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dateStr(d);
}

function readStored(): StreakData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (
        parsed !== null &&
        typeof parsed === 'object' &&
        'streak' in parsed &&
        'lastWonDate' in parsed &&
        typeof (parsed as StreakData).streak === 'number' &&
        typeof (parsed as StreakData).lastWonDate === 'string'
      ) {
        return parsed as StreakData;
      }
    }
  } catch { /* storage unavailable */ }
  return { streak: 0, lastWonDate: '' };
}

function writeStored(data: StreakData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch { /* storage unavailable */ }
}

/**
 * Tracks a player's consecutive daily win streak in localStorage.
 *
 * `streak`     — current streak count (0 before first win)
 * `recordWin`  — call once when the player wins; idempotent within the same day
 */
export function useStreak() {
  const [streak, setStreak] = useState<number>(() => readStored().streak);

  const recordWin = useCallback(() => {
    const today = todayStr();
    const yesterday = yesterdayStr();
    const stored = readStored();

    let newStreak: number;
    if (stored.lastWonDate === today) {
      // Already recorded today — idempotent, don't double-count
      newStreak = stored.streak;
    } else if (stored.lastWonDate === yesterday) {
      // Continuing the streak
      newStreak = stored.streak + 1;
    } else {
      // Starting a fresh streak
      newStreak = 1;
    }

    writeStored({ streak: newStreak, lastWonDate: today });
    setStreak(newStreak);
  }, []);

  return { streak, recordWin };
}
