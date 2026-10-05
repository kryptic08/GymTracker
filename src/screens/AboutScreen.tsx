import React from 'react';
import {ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Platform} from 'react-native';

import {useTheme} from '../theme/ThemeProvider';
import {AppText} from '../components/m3/AppText';
import {TopAppBar} from '../components/m3/NavigationBar';
import {Card, Divider} from '../components/m3/Surface';
import {ListRow} from '../components/m3/Sheet';
import {useAppStore} from '../store/AppStore';
import {ScreenNav} from '../navigation/types';

export function AboutScreen({navigation}: {navigation: ScreenNav}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {data} = useAppStore();

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.surface}}>
      <TopAppBar
        title="About"
        onBack={navigation.canGoBack?.() ? navigation.goBack : undefined}
      />
      <ScrollView contentContainerStyle={{paddingBottom: insets.bottom + 32, padding: 16, gap: 12}}>
        <Card>
          <View style={{gap: 6}}>
            <AppText variant="headlineSmall" color={theme.colors.onSurface}>
              werk
            </AppText>
            <AppText variant="bodyMedium" color={theme.colors.onSurfaceVariant}>
              A local-first workout log built with React Native and Material 3.
            </AppText>
          </View>
        </Card>

        <Card>
          <View style={{gap: 4}}>
            <AppText variant="labelLarge" color={theme.colors.onSurfaceVariant}>
              How your data is stored
            </AppText>
            <AppText variant="bodyMedium" color={theme.colors.onSurface}>
              Everything lives in AsyncStorage on this device: {data.sessions.length}{' '}
              workouts, {data.templates.length} templates and {data.exercises.length}{' '}
              exercises. Writes are debounced and flushed whenever the app leaves the
              foreground.
            </AppText>
          </View>
        </Card>

        <Card>
          <View style={{gap: 4}}>
            <AppText variant="labelLarge" color={theme.colors.onSurfaceVariant}>
              Permissions
            </AppText>
            <Divider />
            <ListRow title="Vibrate" subtitle="Set and rest-timer feedback" />
            <Divider inset={16} />
            <ListRow title="Post notifications" subtitle="Rest-timer alert when backgrounded" />
            <Divider inset={16} />
            <ListRow title="Exact alarms" subtitle="Keeps the rest alert on time" />
            <Divider inset={16} />
            <ListRow
              title="No internet access"
              subtitle="The release build does not request the network permission"
            />
          </View>
        </Card>

        <Card>
          <View style={{gap: 4}}>
            <AppText variant="labelLarge" color={theme.colors.onSurfaceVariant}>
              Icons
            </AppText>
            <AppText variant="bodyMedium" color={theme.colors.onSurface}>
              Bundled Material Symbols subsets, generated locally so no font or image
              is fetched at runtime. Runtime: {Platform.OS} {Platform.Version}.
            </AppText>
          </View>
        </Card>

        <View style={{paddingHorizontal: 4}}>
          <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
            Calorie estimates are approximations derived from body weight, duration and
            training volume. Treat them as a rough guide, not a measurement.
          </AppText>
        </View>
      </ScrollView>
    </View>
  );
}
