import React from 'react';
import {Platform} from 'react-native';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import {
  createNativeStackNavigator,
} from '@react-navigation/native-stack';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';

import {IconName} from '../theme/Icon';
import {useTheme} from '../theme/ThemeProvider';
import {NavigationBar} from '../components/m3/NavigationBar';
import {HomeScreen} from '../screens/HomeScreen';
import {WorkoutScreen} from '../screens/WorkoutScreen';
import {SessionPreviewScreen} from '../screens/SessionPreviewScreen';
import {SummaryScreen} from '../screens/SummaryScreen';
import {HistoryScreen} from '../screens/HistoryScreen';
import {StatsScreen} from '../screens/StatsScreen';
import {LibraryScreen} from '../screens/LibraryScreen';
import {TemplatesScreen} from '../screens/TemplatesScreen';
import {ScheduleScreen} from '../screens/ScheduleScreen';
import {SettingsScreen} from '../screens/SettingsScreen';
import {AboutScreen} from '../screens/AboutScreen';
import {EditSessionScreen} from '../screens/EditSessionScreen';
import {ExerciseDetailScreen} from '../screens/ExerciseDetailScreen';
import {RootStackParamList, TabParamList} from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<TabParamList>();

const TAB_ORDER: (keyof TabParamList)[] = [
  'Today',
  'History',
  'Stats',
  'Library',
  'Settings',
];

const TAB_META: Record<keyof TabParamList, {label: string; icon: IconName}> = {
  Today: {label: 'Today', icon: 'home'},
  History: {label: 'History', icon: 'history'},
  Stats: {label: 'Stats', icon: 'bar-chart'},
  Library: {label: 'Exercises', icon: 'fitness'},
  Settings: {label: 'Settings', icon: 'settings'},
};

/**
 * The Material 3 bar is rendered by this app instead of the navigator's default
 * bar, so the active indicator pill, icon fill and ripple all come from the same
 * design tokens as the rest of the UI. The tab navigator is used only for its
 * state machine and for bubbling unhandled routes up to the stack — which is how
 * a tab screen can navigate to `Workout` or `Summary`.
 */
function TabsNavigator() {
  return (
    <Tabs.Navigator
      screenOptions={{headerShown: false}}
      tabBar={({state, navigation}) => (
        <NavigationBar
          activeKey={state.routeNames[state.index] as string}
          onSelect={key => {
            const event = navigation.emit({
              type: 'tabPress',
              target: state.key,
              canPreventDefault: true,
            });
            if (!event.defaultPrevented) {
              navigation.navigate(key as keyof TabParamList);
            }
          }}
          destinations={TAB_ORDER.map(key => ({
            key,
            label: TAB_META[key].label,
            icon: TAB_META[key].icon,
          }))}
        />
      )}>
      <Tabs.Screen name="Today" component={HomeScreen} />
      <Tabs.Screen name="History" component={HistoryScreen} />
      <Tabs.Screen name="Stats" component={StatsScreen} />
      <Tabs.Screen name="Library" component={LibraryScreen} />
      <Tabs.Screen name="Settings" component={SettingsScreen} />
    </Tabs.Navigator>
  );
}

export function RootNavigator() {
  const theme = useTheme();
  const base = theme.dark ? DarkTheme : DefaultTheme;

  return (
    <NavigationContainer
      theme={{
        ...base,
        colors: {
          ...base.colors,
          primary: theme.colors.primary,
          background: theme.colors.surface,
          card: theme.colors.surface,
          text: theme.colors.onSurface,
          border: theme.colors.outlineVariant,
          notification: theme.colors.error,
        },
      }}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: {backgroundColor: theme.colors.surface},
          animation: Platform.OS === 'android' ? 'slide_from_right' : 'default',
        }}>
        <Stack.Screen name="Tabs" component={TabsNavigator} />
        <Stack.Screen name="Workout" component={WorkoutScreen} />
        <Stack.Screen
          name="SessionPreview"
          component={SessionPreviewScreen}
          options={{presentation: 'modal'}}
        />
        <Stack.Screen name="Summary" component={SummaryScreen} />
        <Stack.Screen name="EditSession" component={EditSessionScreen} />
        <Stack.Screen name="Templates" component={TemplatesScreen} />
        <Stack.Screen name="Schedule" component={ScheduleScreen} />
        <Stack.Screen name="About" component={AboutScreen} />
        <Stack.Screen name="ExerciseDetail" component={ExerciseDetailScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
