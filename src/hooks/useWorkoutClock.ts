import {useEffect, useState} from 'react';
import {AppState} from 'react-native';

import {WorkoutSession} from '../types/workout';
import {calculateWorkoutDuration} from '../utils/calculations';

/**
 * Live workout clock.
 *
 * Derived from `startedAt` (or `completedAt`), so a process kill, a reboot or a
 * swipe-away mid-workout cannot lose elapsed time. Ticks only to refresh the
 * digits; the value itself is always recomputed from the timestamps.
 */
export function useWorkoutClock(session: WorkoutSession | null): number {
  const [elapsed, setElapsed] = useState(() =>
    session ? calculateWorkoutDuration(session) : 0,
  );

  useEffect(() => {
    const compute = () => (session ? calculateWorkoutDuration(session) : 0);
    setElapsed(compute());
    if (!session || session.status !== 'in_progress' || !session.startedAt) {
      return;
    }
    const id = setInterval(() => setElapsed(compute()), 1000);
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        setElapsed(compute());
      }
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [session, session?.startedAt, session?.completedAt, session?.status]);

  return elapsed;
}

/**
 * Prompts the user when a workout has been running for a long time without any
 * recorded set, which is the usual sign that the app was killed mid-session and
 * the clock is now lying.
 */
export function useStaleWorkout(session: WorkoutSession | null): boolean {
  const [stale, setStale] = useState(false);
  useEffect(() => {
    if (!session || session.status !== 'in_progress' || !session.startedAt) {
      setStale(false);
      return;
    }
    const hasWork = session.exercises.some(row => row.sets.some(s => s.completed));
    const started = new Date(session.startedAt).getTime();
    const staleAfterMs = 3 * 60 * 60 * 1000;
    setStale(!hasWork && Date.now() - started > staleAfterMs);
  }, [session]);
  return stale;
}
