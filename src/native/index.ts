import {NativeModules, Platform} from 'react-native';

/**
 * Typed wrappers around the app-local Kotlin modules.
 *
 * Everything degrades gracefully: on a platform (or a build) where a module is
 * missing — an emulator without a vibrator, a unit test runner — the wrapper
 * returns a safe default instead of throwing, so the JS never has to care.
 */

export type SystemTheme = 'light' | 'dark';

type ColorScheme = Record<string, string>;

type MaterialYouNative = {
  isDynamicColorAvailable(): Promise<boolean>;
  getSystemTheme(): Promise<SystemTheme>;
  getColorScheme(dark: boolean): Promise<ColorScheme | null>;
};

const materialYou = NativeModules.MaterialYou as MaterialYouNative | undefined;

export const nativeMaterialYou = {
  isDynamicColorAvailable: async (): Promise<boolean> => {
    if (Platform.OS !== 'android' || !materialYou) {
      return false;
    }
    try {
      return await materialYou.isDynamicColorAvailable();
    } catch {
      return false;
    }
  },
  getSystemTheme: async (): Promise<SystemTheme> => {
    if (!materialYou) {
      return 'light';
    }
    try {
      return await materialYou.getSystemTheme();
    } catch {
      return 'light';
    }
  },
  getColorScheme: async (dark: boolean): Promise<ColorScheme | null> => {
    if (Platform.OS !== 'android' || !materialYou) {
      return null;
    }
    try {
      return await materialYou.getColorScheme(dark);
    } catch {
      return null;
    }
  },
};

type FeedbackNative = {
  vibrate(durationMs: number): Promise<boolean>;
  beep(): Promise<boolean>;
  isVibratorAvailable(): Promise<boolean>;
  canPostNotifications(): Promise<boolean>;
  requestNotificationPermission(): Promise<boolean>;
  setSystemBarAppearance(darkSurface: boolean): void;
  keepScreenOn(enabled: boolean): Promise<boolean>;
  openAppSettings(): Promise<boolean>;
};

const feedback = NativeModules.GymFeedback as FeedbackNative | undefined;

export const nativeFeedback = {
  vibrate: async (durationMs: number): Promise<boolean> => {
    if (!feedback) {
      return false;
    }
    try {
      return await feedback.vibrate(durationMs);
    } catch {
      return false;
    }
  },
  vibratePattern: async (pattern: number[]): Promise<boolean> => {
    if (!feedback || pattern.length === 0) {
      return false;
    }
    for (const segment of pattern) {
      // The Kotlin module takes a single duration; gaps are simply not emitted.
      // eslint-disable-next-line no-await-in-loop
      await nativeFeedback.vibrate(segment);
    }
    return true;
  },
  beep: async (): Promise<boolean> => {
    if (!feedback) {
      return false;
    }
    try {
      return await feedback.beep();
    } catch {
      return false;
    }
  },
  isVibratorAvailable: async (): Promise<boolean> => {
    if (!feedback) {
      return false;
    }
    try {
      return await feedback.isVibratorAvailable();
    } catch {
      return false;
    }
  },
  canPostNotifications: async (): Promise<boolean> => {
    if (!feedback) {
      return false;
    }
    try {
      return await feedback.canPostNotifications();
    } catch {
      return false;
    }
  },
  requestNotificationPermission: async (): Promise<boolean> => {
    if (!feedback) {
      return false;
    }
    try {
      return await feedback.requestNotificationPermission();
    } catch {
      return false;
    }
  },
  setSystemBarAppearance: (darkSurface: boolean): void => {
    try {
      feedback?.setSystemBarAppearance(darkSurface);
    } catch {
      // Non-fatal: the bars simply keep the launch-theme appearance.
    }
  },
  keepScreenOn: async (enabled: boolean): Promise<boolean> => {
    if (!feedback) {
      return false;
    }
    try {
      return await feedback.keepScreenOn(enabled);
    } catch {
      return false;
    }
  },
  openAppSettings: async (): Promise<boolean> => {
    if (!feedback) {
      return false;
    }
    try {
      return await feedback.openAppSettings();
    } catch {
      return false;
    }
  },
};

type RestTimerNative = {
  setAppForeground(foreground: boolean): void;
  schedule(
    endsAtEpochMs: number,
    title: string,
    body: string,
    useSound: boolean,
    useVibration: boolean,
  ): Promise<boolean>;
  cancel(): Promise<boolean>;
  showCountdown(
    label: string,
    remainingSeconds: number,
    totalSeconds: number,
  ): Promise<boolean>;
  hideCountdown(): Promise<boolean>;
};

const restTimer = NativeModules.GymRestTimer as RestTimerNative | undefined;

export const nativeRestTimer = {
  setAppForeground: (foreground: boolean): void => {
    try {
      restTimer?.setAppForeground(foreground);
    } catch {
      // Non-fatal.
    }
  },
  schedule: async (input: {
    endsAt: number;
    title: string;
    body: string;
    sound: boolean;
    vibrate: boolean;
  }): Promise<boolean> => {
    if (!restTimer) {
      return false;
    }
    try {
      return await restTimer.schedule(
        input.endsAt,
        input.title,
        input.body,
        input.sound,
        input.vibrate,
      );
    } catch {
      return false;
    }
  },
  cancel: async (): Promise<boolean> => {
    if (!restTimer) {
      return false;
    }
    try {
      return await restTimer.cancel();
    } catch {
      return false;
    }
  },
  /**
   * Mirrors the running rest interval into the shade as a system chronometer, so
   * the user can read the time left without unlocking the phone.
   */
  showCountdown: async (label: string, remainingSeconds: number, totalSeconds: number): Promise<boolean> => {
    if (!restTimer) {
      return false;
    }
    try {
      return await restTimer.showCountdown(label, remainingSeconds, totalSeconds);
    } catch {
      return false;
    }
  },
  hideCountdown: async (): Promise<boolean> => {
    if (!restTimer) {
      return false;
    }
    try {
      return await restTimer.hideCountdown();
    } catch {
      return false;
    }
  },
};

type ExportedBackup = {path: string; uri: string; name: string; size: number};
type PickedBackup = {contents: string; name: string} | null;

type BackupNative = {
  writeBackup(fileName: string, contents: string): Promise<ExportedBackup>;
  shareBackup(fileName: string): Promise<boolean>;
  pickBackup(): Promise<PickedBackup>;
};

const backup = NativeModules.GymBackup as BackupNative | undefined;

export const nativeBackup = {
  isAvailable: (): boolean => Platform.OS === 'android' && backup != null,
  write: async (fileName: string, contents: string): Promise<ExportedBackup> => {
    if (!backup) {
      throw new Error('Backup module unavailable on this platform');
    }
    return backup.writeBackup(fileName, contents);
  },
  share: async (fileName: string): Promise<boolean> => {
    if (!backup) {
      return false;
    }
    return backup.shareBackup(fileName);
  },
  pick: async (): Promise<PickedBackup> => {
    if (!backup) {
      return null;
    }
    return backup.pickBackup();
  },
};
