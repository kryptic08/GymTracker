import React, {useMemo, useState} from 'react';
import {ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {useTheme} from '../theme/ThemeProvider';
import {AppText} from '../components/m3/AppText';
import {Chip} from '../components/m3/Inputs';
import {TopAppBar} from '../components/m3/NavigationBar';
import {Card, Divider} from '../components/m3/Surface';
import {BarChart} from '../components/summary/Stats';
import {useAppStore} from '../store/AppStore';
import {exerciseHistory} from '../store/selectors';
import {estimateOneRepMax} from '../utils/calculations';
import {formatShortDate, pluralize} from '../utils/dateUtils';
import {formatWeight, isCompletedSet} from '../utils/weightUtils';
import {ScreenNav} from '../navigation/types';

/** Everything ever logged for one movement, newest first. */
export function ExerciseDetailScreen({
  navigation,
  route,
}: {
  navigation: ScreenNav;
  route: {params?: {exerciseId?: string}};
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {data} = useAppStore();
  const [onlyRecords, setOnlyRecords] = useState(false);

  const exercise = data.exercises.find(e => e.id === route.params?.exerciseId) ?? null;
  const history = useMemo(
    () => (exercise ? exerciseHistory(data, exercise.id) : []),
    [data, exercise],
  );

  const bests = useMemo(() => {
    let heaviest = 0;
    let top1RM = 0;
    for (const entry of history) {
      for (const set of entry.sets) {
        heaviest = Math.max(heaviest, set.weight);
        top1RM = Math.max(top1RM, estimateOneRepMax(set.weight, set.reps));
      }
    }
    return {heaviest, top1RM};
  }, [history]);

  if (!exercise) {
    return (
      <View style={{flex: 1, backgroundColor: theme.colors.surface, justifyContent: 'center', padding: 24}}>
        <AppText variant="titleLarge" color={theme.colors.onSurface} center>
          Exercise not found
        </AppText>
      </View>
    );
  }

  const rows = onlyRecords
    ? history.filter(entry =>
        entry.sets.some(
          set =>
            set.weight === bests.heaviest ||
            estimateOneRepMax(set.weight, set.reps) === bests.top1RM,
        ),
      )
    : history;

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.surface}}>
      <TopAppBar
        title={exercise.name}
        subtitle={exercise.muscleGroup}
        onBack={navigation.canGoBack?.() ? navigation.goBack : undefined}
      />
      <ScrollView contentContainerStyle={{paddingBottom: insets.bottom + 32, padding: 16, gap: 12}}>
        <View style={{flexDirection: 'row', gap: 10}}>
          <Card style={{flex: 1}}>
            <View style={{gap: 4}}>
              <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
                Heaviest
              </AppText>
              <AppText variant="headlineSmall" color={theme.colors.onSurface}>
                {bests.heaviest > 0 ? formatWeight(bests.heaviest, 'kg') : '—'}
              </AppText>
            </View>
          </Card>
          <Card style={{flex: 1}}>
            <View style={{gap: 4}}>
              <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
                Best est. 1RM
              </AppText>
              <AppText variant="headlineSmall" color={theme.colors.onSurface}>
                {bests.top1RM > 0 ? `${Math.round(bests.top1RM)} kg` : '—'}
              </AppText>
            </View>
          </Card>
          <Card style={{flex: 1}}>
            <View style={{gap: 4}}>
              <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
                Sessions
              </AppText>
              <AppText variant="headlineSmall" color={theme.colors.onSurface}>
                {history.length}
              </AppText>
            </View>
          </Card>
        </View>

        {exercise.notes ? (
          <Card>
            <View style={{gap: 4}}>
              <AppText variant="labelMedium" color={theme.colors.onSurfaceVariant}>
                Cues
              </AppText>
              <AppText variant="bodyMedium" color={theme.colors.onSurface}>
                {exercise.notes}
              </AppText>
            </View>
          </Card>
        ) : null}

        {history.length > 1 ? (
          <Card>
            <View style={{gap: 10}}>
              <AppText variant="labelLarge" color={theme.colors.onSurfaceVariant}>
                Heaviest load over time
              </AppText>
              <BarChart
                height={110}
                data={[...history]
                  .reverse()
                  .slice(-12)
                  .map(entry => ({
                    label: formatShortDate(entry.date).slice(0, 5),
                    value: Math.max(...entry.sets.map(s => s.weight)),
                  }))}
              />
            </View>
          </Card>
        ) : null}

        <View style={{flexDirection: 'row', gap: 8}}>
          <Chip
            label="All sessions"
            selected={!onlyRecords}
            onPress={() => setOnlyRecords(false)}
          />
          <Chip
            label="Records only"
            icon="emoji-events"
            selected={onlyRecords}
            onPress={() => setOnlyRecords(true)}
          />
        </View>

        {rows.length === 0 ? (
          <Card>
            <AppText variant="bodyMedium" color={theme.colors.onSurfaceVariant} center>
              {history.length === 0
                ? 'You have not logged this exercise yet.'
                : 'No sessions match that filter.'}
            </AppText>
          </Card>
        ) : null}

        {rows.map(entry => (
          <Card key={entry.sessionId}>
            <View style={{gap: 8}}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                <AppText variant="titleSmall" color={theme.colors.onSurface} style={{flex: 1}}>
                  {formatShortDate(entry.date)}
                </AppText>
                <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
                  {entry.sets.filter(isCompletedSet).length}{' '}
                  {pluralize(entry.sets.length, 'set')}
                </AppText>
              </View>
              <Divider />
              {entry.sets.map(set => (
                <View key={set.id} style={{flexDirection: 'row', gap: 10}}>
                  <AppText
                    variant="bodyMedium"
                    color={theme.colors.onSurfaceVariant}
                    style={{width: 24}}>
                    {set.setNumber}
                  </AppText>
                  <AppText variant="bodyLarge" color={theme.colors.onSurface} style={{flex: 1}}>
                    {formatWeight(set.weight, set.weightUnit)} × {set.reps}
                  </AppText>
                  {set.rpe != null ? <Chip label={`RPE ${set.rpe}`} /> : null}
                </View>
              ))}
            </View>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}
