import React, {useCallback, useMemo, useState} from 'react';
import {ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {useTheme} from '../theme/ThemeProvider';
import {AppText} from '../components/m3/AppText';
import {Button} from '../components/m3/Button';
import {Chip} from '../components/m3/Inputs';
import {TopAppBar} from '../components/m3/NavigationBar';
import {Card, Divider} from '../components/m3/Surface';
import {useAppStore} from '../store/AppStore';
import {useWorkoutActions} from '../store/useWorkoutActions';
import {formatLongDate, formatRestTime, pluralize, todayKey} from '../utils/dateUtils';
import {formatWeight} from '../utils/weightUtils';
import {lastKnownPerformance, templateForDate} from '../store/selectors';
import {ScreenNav} from '../navigation/types';

/**
 * "What am I about to train?" — shown before a session exists, so the plan can be
 * adjusted (or started as-is) without creating a half-empty workout first.
 */
export function SessionPreviewScreen({
  navigation,
  route,
}: {
  navigation: ScreenNav;
  route: {params?: {date?: string}};
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {data} = useAppStore();
  const workout = useWorkoutActions();
  const date = route.params?.date ?? todayKey();

  const template = useMemo(() => templateForDate(data, date), [data, date]);
  const latest = useMemo(() => lastKnownPerformance(data), [data]);
  const [removed, setRemoved] = useState<string[]>([]);

  const onStart = useCallback(() => {
    const session = workout.startSession(date);
    navigation.navigate('Workout', {sessionId: session.id});
  }, [workout, date, navigation]);

  if (!template) {
    return (
      <View style={{flex: 1, backgroundColor: theme.colors.surface}}>
        <TopAppBar
          title="Rest day"
          onBack={navigation.canGoBack?.() ? navigation.goBack : undefined}
        />
        <View style={{flex: 1, justifyContent: 'center', padding: 24, gap: 12}}>
          <AppText variant="titleLarge" color={theme.colors.onSurface} center>
            {formatLongDate(date)} is a rest day.
          </AppText>
          <AppText variant="bodyMedium" color={theme.colors.onSurfaceVariant} center>
            Change the assignment in the schedule, or train something anyway.
          </AppText>
          <Button label="Back" onPress={() => navigation.goBack()} />
        </View>
      </View>
    );
  }

  const included = template.exercises.filter(entry => !removed.includes(entry.id));
  const totalSets = included.reduce((sum, entry) => sum + entry.sets, 0);

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.surface}}>
      <TopAppBar
        title={template.name}
        subtitle={formatLongDate(date)}
        onBack={navigation.canGoBack?.() ? navigation.goBack : undefined}
      />
      <ScrollView contentContainerStyle={{paddingBottom: insets.bottom + 120, padding: 16, gap: 12}}>
        <Card>
          <View style={{gap: 6}}>
            <AppText variant="bodyMedium" color={theme.colors.onSurfaceVariant}>
              {included.length} {pluralize(included.length, 'exercise')} · {totalSets}{' '}
              {pluralize(totalSets, 'set')}
              {template.muscleSummary.length ? ` · ${template.muscleSummary.join(', ')}` : ''}
            </AppText>
            {removed.length > 0 ? (
              <View style={{flexDirection: 'row', gap: 8, alignItems: 'center'}}>
                <AppText
                  variant="bodySmall"
                  color={theme.colors.onSurfaceVariant}
                  style={{flex: 1}}>
                  {removed.length} skipped for this session only — the template is
                  unchanged.
                </AppText>
                <Button label="Undo" size="sm" variant="text" onPress={() => setRemoved([])} />
              </View>
            ) : null}
          </View>
        </Card>

        {template.exercises.map((entry, index) => {
          const exercise = data.exercises.find(e => e.id === entry.exerciseId);
          const previous = latest[entry.exerciseId];
          const skipped = removed.includes(entry.id);
          return (
            <Card key={entry.id} style={skipped ? {opacity: 0.5} : undefined}>
              <View style={{gap: 10}}>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 10,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: theme.colors.surfaceContainerHighest,
                    }}>
                    <AppText variant="labelMedium" color={theme.colors.onSurfaceVariant}>
                      {index + 1}
                    </AppText>
                  </View>
                  <View style={{flex: 1, gap: 2}}>
                    <AppText variant="titleSmall" color={theme.colors.onSurface}>
                      {exercise?.name ?? 'Removed exercise'}
                    </AppText>
                    {exercise?.muscleGroup ? (
                      <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
                        {exercise.muscleGroup}
                      </AppText>
                    ) : null}
                  </View>
                  <Button
                    label={skipped ? 'Include' : 'Skip'}
                    size="sm"
                    variant="text"
                    onPress={() =>
                      setRemoved(current =>
                        skipped
                          ? current.filter(id => id !== entry.id)
                          : [...current, entry.id],
                      )
                    }
                  />
                </View>
                <Divider />
                <View style={{flexDirection: 'row', gap: 12, alignItems: 'center', flexWrap: 'wrap'}}>
                  <Chip label={`${entry.sets} ${pluralize(entry.sets, 'set')}`} icon="repeat" />
                  <Chip label={`${formatRestTime(entry.restSeconds)} rest`} icon="timer" />
                  {previous ? (
                    <Chip
                      label={`last ${formatWeight(previous.weight, previous.weightUnit)} × ${previous.reps}`}
                      icon="history"
                      tone="primary"
                    />
                  ) : null}
                </View>
                {exercise?.notes ? (
                  <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
                    {exercise.notes}
                  </AppText>
                ) : null}
              </View>
            </Card>
          );
        })}

        {data.settings.trainingRules.trim() ? (
          <Card>
            <View style={{gap: 6}}>
              <AppText variant="labelMedium" color={theme.colors.onSurfaceVariant}>
                Your training rules
              </AppText>
              <AppText variant="bodyMedium" color={theme.colors.onSurface}>
                {data.settings.trainingRules}
              </AppText>
            </View>
          </Card>
        ) : null}
      </ScrollView>

      <View
        style={{
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: insets.bottom + 16,
        }}>
        <Button
          label={`Start ${template.name}`}
          icon="play"
          onPress={onStart}
          fullWidth
        />
      </View>
    </View>
  );
}
