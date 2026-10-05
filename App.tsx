import React from 'react';
import {ActivityIndicator, StatusBar, View} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';

import {AppStoreProvider, useAppStore} from './src/store/AppStore';
import {ThemeProvider, useTheme} from './src/theme/ThemeProvider';
import {SnackbarProvider} from './src/components/m3/Snackbar';
import {RootNavigator} from './src/navigation/RootNavigator';

/**
 * App root.
 *
 * Order matters here:
 *  - `AppStoreProvider` must sit above `ThemeProvider`, because the theme needs
 *    the user's theme-mode setting and the store must be hydrated before any
 *    screen renders a real value.
 *  - `SafeAreaProvider` wraps everything so edge-to-edge windows can inset the
 *    app bars and the navigation bar correctly.
 *  - `SnackbarProvider` is outermost of the UI providers so any screen, including
 *    the navigator's own modals, can raise a message.
 */
export default function App() {
  return (
    <AppStoreProvider>
      <SafeAreaProvider>
        <ThemeProvider>
          <SnackbarProvider>
            <AppShell />
          </SnackbarProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </AppStoreProvider>
  );
}

function AppShell() {
  const theme = useTheme();
  const {hydrated} = useAppStore();

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.surface}}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle={theme.dark ? 'light-content' : 'dark-content'}
      />
      {hydrated ? (
        <RootNavigator />
      ) : (
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
          }}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      )}
    </View>
  );
}
