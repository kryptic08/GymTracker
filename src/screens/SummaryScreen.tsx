import React, {useMemo} from 'react';
import {ScrollView, Share, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Icon} from '../theme/Icon';
import {useTheme} from '../theme/ThemeProvider';
import {AppText} from '../components/m3/AppText';
import {Button, ButtonRow} from '../components/m3/Button';
import {Chip} from '../components/m3/Inputs';
import {TopAppBar} from '../components/m3/NavigationBar';
import {Card, Divider} from '../components/m3/Surface';
import {InfoRow} from '../components/m3/Snackbar';
import {useSnackbar} from '../components/m3/Snackbar';
import {useAppStore} from '../store/AppStore';
import {bodyWeightKg, personalRecordsOn} from '../store/selectors';
import {calculateWorkoutDuration, findPersonalRecords, estimateOneRepMax} from '../utils/calculations';
import {formatDuration, formatLongDate, pluralize} from '../utils/dateUtils';
import {formatWeight, isCompletedSet, toKg} from '../utils/weightUtils';
import {generateWorkoutSummary, summariseSession} from '../utils/workoutSummary';
import {WorkoutExercise} from '../types/workout';
import {ScreenNav} from '../navigation/types';

export function SummaryScreen({
  navigation,
  route,
}: {
  navigation: ScreenNav;
  route: {params?: {sessionId?: string}};
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {data} = useAppStore();
  const snackbar = useSnackbar();

  const session = useMemo(
    () => data.sessions.find(s => s.id === route.params?.sessionId) ?? null,
    [data.sessions, route.params?.sessionId],
  );

  const bodyWeight = bodyWeightKg(data.settings);
  const profileName = data.settings.profileName.trim();

  const totals = useMemo(
    () => (session ? summariseSession(session, bodyWeight) : null),
    [session, bodyWeight],
  );

  const records = useMemo(() => {
    if (!session) {
      return [];
    }
    return findPersonalRecords(
      session.exercises.map(e => ({date: session.date, sets: e.sets.filter(isCompletedSet)})),
      data.settings.preferredUnit,
    );
  }, [session, data.settings.preferredUnit]);

  const prCount = useMemo(
    () => (session ? personalRecordsOn(data, session) : 0),
    [data, session],
  );

  if (!session || !totals) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.colors.surface,
          justifyContent: 'center',
          padding: 24,
        }}>
        <AppText variant="titleLarge" color={theme.colors.onSurface} center>
          Session not found
        </AppText>
      </View>
    );
  }

  const onShare = async () => {
    try {
      await Share.share({message: generateWorkoutSummary(session, bodyWeight)});
    } catch {
      snackbar.show({message: 'Sharing is not available on this device'});
    }
  };

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.surface}}>
      <TopAppBar
        title="Workout summary"
        onBack={navigation.goBack}
        actions={[{icon: 'share', label: 'Share summary', onPress: onShare}]}
      />

      <ScrollView contentContainerStyle={{paddingBottom: insets.bottom + 32, gap: 12}}>
        <View style={{paddingHorizontal: 20, paddingTop: 8, gap: 8}}>
          {profileName ? (
            <AppText variant="labelLarge" color={theme.colors.primary}>
              {profileName}
            </AppText>
          ) : null}
          <AppText variant="headlineSmall" color={theme.colors.onSurface}>
            {session.templateName}
          </AppText>
          <AppText variant="bodyMedium" color={theme.colors.onSurfaceVariant}>
            {formatLongDate(session.date)}
          </AppText>
          <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap', paddingTop: 4}}>
            <Chip
              label={formatDuration(totals.durationSeconds)}
              icon="timer"
              tone="primary"
            />
            <Chip
              label={`${totals.completedSetCount}/${totals.setCount} sets`}
              icon="check"
            />
            <Chip label={`${totals.totalReps} reps`} icon="repeat" />
            {totals.calories > 0 ? (
              <Chip label={`~${totals.calories} kcal`} icon="local-fire" />
            ) : null}
            {prCount > 0 ? (
              <Chip label={`${prCount} PR`} icon="emoji-events" tone="primary" />
            ) : null}
          </View>
        </View>

        <View style={{paddingHorizontal: 20}}>
          <Card>
            <View style={{gap: 4}}>
              <AppText variant="titleMedium" color={theme.colors.onSurface}>
                Totals
              </AppText>
              <View style={{height: 8}} />
              <Divider />
              <View style={{height: 8}} />
              <InfoRow
                label="Total volume"
                value={`${totals.volumeValue.toFixed(0)} ${totals.volumeUnit}`}
              />
              {totals.volumeMixed ? (
                <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
                  This session mixed kg and lb, so volume was converted to{' '}
                  {totals.volumeUnit}.
                </AppText>
              ) : null}
              <InfoRow label="Exercises trained" value={String(totals.exerciseCount)} />
              <InfoRow label="Sets completed" value={String(totals.completedSetCount)} />
              <InfoRow label="Total reps" value={String(totals.totalReps)} />
              <InfoRow
                label="Estimated calories"
                value={totals.calories > 0 ? `~${totals.calories} kcal` : 'Not enough data'}
                valueColor={totals.calories > 0 ? undefined : theme.colors.onSurfaceVariant}
              />
              <InfoRow
                label="Finished at"
                value={session.completedAt ? formatDuration(calculateWorkoutDuration(session)) : '—'}
              />
            </View>
          </Card>
        </View>

        {session.exercises
          .filter(e => e.sets.some(isCompletedSet))
          .map(exercise => {
            const best = exercise.sets
              .filter(isCompletedSet)
              .reduce(
                (acc, s) => Math.max(acc, estimateOneRepMax(s.weight, s.reps)),
                0,
              );
            return (
              <View key={exercise.id} style={{paddingHorizontal: 20}}>
                <Card>
                  <View style={{gap: 8}}>
                    <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                      <AppText
                        variant="titleMedium"
                        color={theme.colors.onSurface}
                        style={{flex: 1}}>
                        {exercise.name}
                      </AppText>
                      {best > 0 ? (
                        <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
                          e1RM {Math.round(toKg(best, exerciseUnit(exercise)))} kg
                        </AppText>
                      ) : null}
                    </View>
                    <Divider />
                    {exercise.sets.filter(isCompletedSet).map(set => (
                      <View
                        key={set.id}
                        style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                        <AppText
                          variant="bodyMedium"
                          color={theme.colors.onSurfaceVariant}
                          style={{width: 28}}>
                          {set.setNumber}
                        </AppText>
                        <AppText variant="bodyLarge" color={theme.colors.onSurface} style={{flex: 1}}>
                          {formatWeight(set.weight, set.weightUnit)} × {set.reps}
                        </AppText>
                        {set.rpe != null ? (
                          <Chip label={`RPE ${set.rpe}`} icon="bolt" />
                        ) : null}
                        {set.isFailure ? (
                          <Chip label="Missed" icon="warning" tone="primary" />
                        ) : null}
                      </View>
                    ))}
                  </View>
                </Card>
              </View>
            );
          })}

        {session.notes ? (
          <View style={{paddingHorizontal: 20}}>
            <Card>
              <View style={{gap: 6}}>
                <AppText variant="labelMedium" color={theme.colors.onSurfaceVariant}>
                  Your note
                </AppText>
                <AppText variant="bodyMedium" color={theme.colors.onSurface}>
                  {session.notes}
                </AppText>
              </View>
            </Card>
          </View>
        ) : null}

        {records.length > 0 ? (
          <View style={{paddingHorizontal: 20}}>
            <Card>
              <View style={{gap: 8}}>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                  <Icon name="emoji-events" size={18} color={theme.colors.primary} />
                  <AppText variant="titleMedium" color={theme.colors.onSurface}>
                    Session bests
                  </AppText>
                </View>
                {records.slice(0, 6).map((record, index) => (
                  <InfoRow
                    key={`${record.label}-${index}`}
                    label={`${record.label}${record.estimated ? ' (est.)' : ''}`}
                    value={`${record.value} ${record.unit}`}
                    valueColor={theme.colors.primary}
                  />
                ))}
              </View>
            </Card>
          </View>
        ) : null}

        <View style={{paddingHorizontal: 20, paddingTop: 8}}>
          <ButtonRow>
            <Button
              label="Edit"
              icon="edit"
              variant="tonal"
              onPress={() => navigation.navigate('EditSession', {sessionId: session.id})}
              style={{flex: 1}}
            />
            <Button
              label="Share"
              icon="share"
              onPress={onShare}
              style={{flex: 1}}
            />
          </ButtonRow>
        </View>

        <View style={{paddingHorizontal: 20}}>
          <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
            Calorie figures are a rough estimate from body weight and training volume,
            not a measurement. {pluralize(totals.setCount, 'set')}{' '}
            {totals.setCount === 1 ? 'was' : 'were'} logged.
          </AppText>
        </View>
      </ScrollView>
    </View>
  );
}

/** e1RM is unit-agnostic mathematically, but the label is not, so normalise to kg. */
function exerciseUnit(exercise: WorkoutExercise): 'kg' | 'lb' {
  return exercise.sets[0]?.weightUnit ?? 'kg';
}
