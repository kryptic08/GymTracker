import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react';
import {AppState, AppStateStatus} from 'react-native';

import {
  AppData,
  Exercise,
  ScheduleValue,
  Settings,
  WorkoutSession,
  WorkoutTemplate,
  WeekdayKey,
} from '../types/workout';
import {createInitialData, storage} from '../storage/storage';
import {Action, Slice, State, reducer} from './reducer';

export type AppActions = {
  updateSettings(patch: Partial<Settings>): void;
  upsertExercise(exercise: Exercise): void;
  removeExercise(id: string): void;
  upsertTemplate(template: WorkoutTemplate): void;
  removeTemplate(id: string): void;
  setScheduleDay(weekday: WeekdayKey, value: ScheduleValue): void;
  setDateOverride(dateKey: string, value: ScheduleValue): void;
  clearDateOverride(dateKey: string): void;
  putSession(session: WorkoutSession): void;
  removeSession(id: string): void;
  setMeta(patch: Partial<State['data']['meta']>): void;
  replaceAll(data: AppData): void;
  resetToSeeds(): Promise<void>;
};

type StoreValue = {
  data: AppData;
  hydrated: boolean;
  actions: AppActions;
};

const StoreContext = createContext<StoreValue | null>(null);

const WRITE_DEBOUNCE_MS = 220;

/** Writes are debounced so a burst of set taps becomes a single write. */
function useSliceWriter(state: State, dispatch: React.Dispatch<Action>) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const flush = useCallback(async () => {
    const {data, dirty} = stateRef.current;
    const slices = Object.keys(dirty) as Slice[];
    if (slices.length === 0) {
      return;
    }
    try {
      await Promise.all(
        slices.map(slice => {
          switch (slice) {
            case 'meta':
              return storage.saveMeta(data.meta);
            case 'settings':
              return storage.saveSettings(data.settings);
            case 'exercises':
              return storage.saveExercises(data.exercises);
            case 'templates':
              return storage.saveTemplates(data.templates);
            case 'schedule':
              return storage.saveSchedule(data.schedule);
            case 'overrides':
              return storage.saveOverrides(data.scheduleOverrides);
            case 'sessions':
              return storage.saveSessions(data.sessions);
          }
        }),
      );
      dispatch({type: 'cleaned', slices});
    } catch {
      // Keep the dirty flags so the next change retries the write.
    }
  }, [dispatch]);

  useEffect(() => {
    if (!state.hydrated) {
      return;
    }
    if (Object.keys(state.dirty).length === 0) {
      return;
    }
    if (timer.current) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(flush, WRITE_DEBOUNCE_MS);
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    };
  }, [state, state.hydrated, flush]);

  // Android may kill a backgrounded process without further notice, so anything
  // still pending is flushed as soon as the app leaves the foreground.
  useEffect(() => {
    const onChange = (status: AppStateStatus) => {
      if (status !== 'active') {
        void flush();
      }
    };
    const sub = AppState.addEventListener('change', onChange);
    return () => sub.remove();
  }, [flush]);
}

export function AppStoreProvider({children}: {children: React.ReactNode}) {
  const [state, dispatch] = useReducer(reducer, {
    data: createInitialData(),
    hydrated: false,
    dirty: {},
  });


  useSliceWriter(state, dispatch);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await storage.loadAll();
      if (!cancelled) {
        dispatch({type: 'hydrate', data});
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const actions = useMemo<AppActions>(
    () => ({
      updateSettings: patch => dispatch({type: 'settings/update', patch}),
      upsertExercise: exercise => dispatch({type: 'exercises/upsert', exercise}),
      removeExercise: id => dispatch({type: 'exercises/remove', id}),
      upsertTemplate: template => dispatch({type: 'templates/upsert', template}),
      removeTemplate: id => dispatch({type: 'templates/remove', id}),
      setScheduleDay: (weekday, value) => dispatch({type: 'schedule/set', weekday, value}),
      setDateOverride: (dateKey, value) =>
        dispatch({type: 'overrides/set', dateKey, value}),
      clearDateOverride: dateKey => dispatch({type: 'overrides/clear', dateKey}),
      putSession: session => dispatch({type: 'sessions/put', session}),
      removeSession: id => dispatch({type: 'sessions/remove', id}),
      setMeta: patch => dispatch({type: 'meta/set', patch}),
      replaceAll: data => dispatch({type: 'hydrate', data}),
      resetToSeeds: async () => {
        await storage.clearAll();
        dispatch({type: 'hydrate', data: createInitialData()});
      },
    }),
    [],
  );

  const value = useMemo<StoreValue>(
    () => ({data: state.data, hydrated: state.hydrated, actions}),
    [state.data, state.hydrated, actions],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useAppStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) {
    throw new Error('useAppStore must be used inside <AppStoreProvider>');
  }
  return value;
}

export function useSettings(): Settings {
  return useAppStore().data.settings;
}

export function useActions(): AppActions {
  return useAppStore().actions;
}
