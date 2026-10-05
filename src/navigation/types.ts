import type {WorkoutSession, WorkoutTemplate} from '../types/workout';

export type Template = WorkoutTemplate;
export type Session = WorkoutSession;

/**
 * Every screen in this app is reachable from a handful of entry points, so the
 * navigation props are kept structural rather than importing the navigator types
 * into each screen. That keeps screens testable in isolation and avoids a cycle
 * between `navigation/` and `screens/`.
 */
export type ScreenNav = {
  // Loosely typed on purpose: React Navigation injects its own object, and a
  // tab screen's `navigate` bubbles unknown routes up to the parent stack.
  navigate: (...args: any[]) => void;
  goBack: () => void;
  canGoBack?: () => boolean;
  push?: (screen: string, params?: object) => void;
  setOptions?: (options: object) => void;
};

export type RootStackParamList = {
  Tabs: undefined;
  Workout: {sessionId: string};
  SessionPreview: {date: string};
  Summary: {sessionId: string};
  EditSession: {sessionId: string};
  Templates: undefined;
  Schedule: undefined;
  About: undefined;
  ExerciseDetail: {exerciseId: string};
};

export type TabParamList = {
  Today: undefined;
  History: undefined;
  Stats: undefined;
  Library: undefined;
  Settings: undefined;
};
