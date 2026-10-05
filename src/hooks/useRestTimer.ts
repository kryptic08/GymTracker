import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AppState, AppStateStatus} from 'react-native';

import {RestTimerState} from '../types/workout';
import {formatRestTime} from '../utils/dateUtils';
import {nativeFeedback, nativeRestTimer} from '../native';
import {useActions, useAppStore, useSettings} from '../store/AppStore';

const TICK_MS = 250;

export type RestTimer = {
  state: RestTimerState;
  remainingSeconds: number;
  /** 0…1, for the progress ring. */
  progress: number;
  running: boolean;
  visible: boolean;
  start: (seconds: number, label?: string) => void;
  pause: () => void;
  resume: () => void;
  toggle: () => void;
  addSeconds: (seconds: number) => void;
  skip: () => void;
  dismiss: () => void;
  setDuration: (seconds: number) => void;
};

/**
 * Rest timer.
 *
 * While running, the source of truth is `endsAt` — a wall-clock instant — not a
 * tick counter. Any remaining time shown is `(endsAt - now) / 1000`, so a
 * backgrounded or even process-killed app resumes with exactly the right number
 * the moment it is foregrounded again. An `AlarmManager` alarm is armed in
 * parallel so the device itself surfaces the alert when JS is not running.
 */
export function useRestTimer(): RestTimer {
  const {data} = useAppStore();
  const actions = useActions();
  const settings = useSettings();
  const state = data.meta.lastRestTimer;

  const [now, setNow] = useState(() => Date.now());
  const warnedRef = useRef(false);
  const firedRef = useRef(false);

  // One shared ticker for every consumer. Cheap, and it keeps every screen
  // showing the same digit at the same instant.
  useEffect(() => {
    if (state.status !== 'running') {
      return;
    }
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, [state.status]);

  // Recompute immediately on every app-state change so returning to the app never
  // shows a stale countdown.
  useEffect(() => {
    const onChange = (status: AppStateStatus) => {
      nativeRestTimer.setAppForeground(status === 'active');
      if (status === 'active') {
        setNow(Date.now());
      }
    };
    const sub = AppState.addEventListener('change', onChange);
    nativeRestTimer.setAppForeground(AppState.currentState === 'active');
    return () => sub.remove();
  }, []);

  const remainingSeconds =
    state.status === 'running' && state.endsAt
      ? Math.max(0, (state.endsAt - now) / 1000)
      : state.status === 'paused'
      ? state.pausedRemainingSeconds ?? 0
      : 0;

  const remainingRounded = Math.ceil(remainingSeconds);
  const total = state.durationSeconds || 1;
  const progress = state.status === 'running' || state.status === 'paused'
    ? Math.min(1, Math.max(0, remainingSeconds / total))
    : 0;

  // Cue the countdown, then the end of the interval, exactly once each.
  useEffect(() => {
    if (state.status !== 'running') {
      warnedRef.current = false;
      firedRef.current = false;
      return;
    }
    if (!firedRef.current && remainingRounded <= 0) {
      firedRef.current = true;
      if (settings.soundEnabled) {
        void nativeFeedback.beep();
      }
      if (settings.vibrateEnabled) {
        void nativeFeedback.vibrate(220);
      }
      void nativeRestTimer.cancel();
      actions.setMeta({lastRestTimer: {...state, status: 'finished'}});
      return;
    }
    if (
      !warnedRef.current &&
      settings.countdownWarningSeconds > 0 &&
      remainingRounded > 0 &&
      remainingRounded <= settings.countdownWarningSeconds
    ) {
      warnedRef.current = true;
      if (settings.soundEnabled) {
        void nativeFeedback.beep();
      }
    }
  }, [remainingRounded, state, actions, settings.soundEnabled, settings.vibrateEnabled, settings.countdownWarningSeconds]);

  /**
   * Mirror the running interval into the notification shade.
   *
   * The platform renders the countdown from a single post, so this only has to
   * fire when the timer starts, is paused/resumed, or drifts by a noticeable
   * amount — not on every tick. It is hidden again as soon as the interval is
   * over, so nothing lingers in the shade.
   */
  const countdownBucket = useMemo(
    () => (state.status === 'running' ? Math.ceil(remainingRounded / 30) : remainingRounded),
    [state.status, remainingRounded],
  );

  useEffect(() => {
    const active = state.status === 'running' || state.status === 'paused';
    if (!settings.notificationEnabled || !active) {
      void nativeRestTimer.hideCountdown();
      return;
    }
    void nativeRestTimer.showCountdown(
      state.label ? `Rest · ${state.label}` : 'Resting',
      remainingRounded,
      state.durationSeconds,
    );
  }, [
    settings.notificationEnabled,
    state.status,
    state.durationSeconds,
    state.label,
    remainingRounded,
    countdownBucket,
  ]);

  const armNative = useCallback(
    (endsAt: number, label: string) => {
      if (!settings.notificationEnabled) {
        return;
      }
      void nativeRestTimer.schedule({
        endsAt,
        title: 'Rest complete',
        body: label ? `${label} — time for your next set.` : 'Time for your next set.',
        sound: settings.soundEnabled,
        vibrate: settings.vibrateEnabled,
      });
    },
    [settings.notificationEnabled, settings.soundEnabled, settings.vibrateEnabled],
  );

  const start = useCallback(
    (seconds: number, label?: string) => {
      const duration = Math.max(5, Math.round(seconds));
      const endsAt = Date.now() + duration * 1000;
      warnedRef.current = false;
      firedRef.current = false;
      setNow(Date.now());
      actions.setMeta({lastRestTimer: {status: 'running', durationSeconds: duration, endsAt, label}});
      armNative(endsAt, label ?? '');
      if (settings.notificationEnabled) {
        // On Android 13+ a notification is silently dropped unless POST_NOTIFICATIONS
        // was granted, and nothing else ever asks for it. The first rest interval
        // is the natural moment: by then the user has seen the timer work.
        void nativeFeedback.requestNotificationPermission();
      }
    },
    [actions, armNative, settings.notificationEnabled],
  );

  const pause = useCallback(() => {
    if (state.status !== 'running') {
      return;
    }
    const remaining = state.endsAt ? Math.max(0, (state.endsAt - Date.now()) / 1000) : 0;
    void nativeRestTimer.cancel();
    actions.setMeta({
      lastRestTimer: {
        ...state,
        status: 'paused',
        endsAt: undefined,
        pausedRemainingSeconds: Math.round(remaining),
      },
    });
  }, [state, actions]);

  const resume = useCallback(() => {
    if (state.status !== 'paused') {
      return;
    }
    const remaining = state.pausedRemainingSeconds ?? 0;
    const endsAt = Date.now() + remaining * 1000;
    warnedRef.current = false;
    setNow(Date.now());
    actions.setMeta({
      lastRestTimer: {...state, status: 'running', endsAt, pausedRemainingSeconds: undefined},
    });
    armNative(endsAt, state.label ?? '');
  }, [state, actions, armNative]);

  const toggle = useCallback(() => {
    if (state.status === 'running') {
      pause();
    } else if (state.status === 'paused') {
      resume();
    } else if (state.status === 'finished') {
      start(state.durationSeconds, state.label);
    }
  }, [state, pause, resume, start]);

  const addSeconds = useCallback(
    (seconds: number) => {
      if (state.status === 'idle' || state.status === 'finished') {
        start(state.durationSeconds || 90, state.label);
        return;
      }
      const current =
        state.status === 'running' && state.endsAt
          ? (state.endsAt - Date.now()) / 1000
          : state.pausedRemainingSeconds ?? 0;
      const next = Math.max(0, current + seconds);
      const duration = state.durationSeconds + seconds;
      if (state.status === 'paused') {
        actions.setMeta({
          lastRestTimer: {
            ...state,
            durationSeconds: duration,
            pausedRemainingSeconds: Math.round(next),
          },
        });
        return;
      }
      const endsAt = Date.now() + next * 1000;
      warnedRef.current = false;
      setNow(Date.now());
      actions.setMeta({
        lastRestTimer: {...state, durationSeconds: duration, endsAt},
      });
      armNative(endsAt, state.label ?? '');
    },
    [state, actions, start, armNative],
  );

  const dismiss = useCallback(() => {
    void nativeRestTimer.cancel();
    actions.setMeta({lastRestTimer: {status: 'idle', durationSeconds: 0}});
  }, [actions]);

  const setDuration = useCallback(
    (seconds: number) => {
      const duration = Math.max(5, Math.round(seconds));
      if (state.status === 'running' && state.endsAt) {
        const endsAt = Date.now() + duration * 1000;
        actions.setMeta({lastRestTimer: {...state, durationSeconds: duration, endsAt}});
        armNative(endsAt, state.label ?? '');
        return;
      }
      actions.setMeta({
        lastRestTimer: {
          ...state,
          durationSeconds: duration,
          pausedRemainingSeconds:
            state.status === 'paused' ? duration : state.pausedRemainingSeconds,
        },
      });
    },
    [state, actions, armNative],
  );

  return {
    state,
    remainingSeconds,
    progress,
    running: state.status === 'running',
    visible: state.status !== 'idle' && state.durationSeconds > 0,
    start,
    pause,
    resume,
    toggle,
    addSeconds,
    skip: dismiss,
    dismiss,
    setDuration,
  };
}

export function formatTimer(seconds: number): string {
  return formatRestTime(Math.max(0, Math.ceil(seconds)));
}
