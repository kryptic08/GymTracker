import React, {useMemo, useState} from 'react';
import {SectionList, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {Icon} from '../theme/Icon';
import {useTheme} from '../theme/ThemeProvider';
import {AppText} from '../components/m3/AppText';
import {Chip} from '../components/m3/Inputs';
import {TopAppBar} from '../components/m3/NavigationBar';
import {Card, PressableSurface} from '../components/m3/Surface';
import {useAppStore} from '../store/AppStore';
import {completedSessions, personalRecordsOn} from '../store/selectors';
import {MONTHS, formatDayAndDate, formatDuration, pluralize, todayKey} from '../utils/dateUtils';
import {calculateTotalReps, sessionProgress} from '../utils/calculations';
import {isCompletedSet} from '../utils/weightUtils';
import {ScreenNav} from '../navigation/types';

type Filter = 'all' | 'completed' | 'prs' | 'muscle';

export function HistoryScreen({navigation}: {navigation: ScreenNav}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {data} = useAppStore();
  const [filter, setFilter] = useState<Filter>('all');
  const [query] = useState('');

  const sessions = useMemo(() => {
    const completed = completedSessions(data);
    const trimmed = query.trim().toLowerCase();
    let list = completed;
    if (trimmed) {
      list = list.filter(
        s =>
          s.templateName.toLowerCase().includes(trimmed) ||
          s.exercises.some(e => e.name.toLowerCase().includes(trimmed)),
      );
    }
    if (filter === 'prs') {
      list = list.filter(s => personalRecordsOn(data, s) > 0);
    }
    if (filter === 'muscle' && trimmed) {
      list = list.filter(s =>
        s.exercises.some(e => (e.muscleGroup ?? '').toLowerCase().includes(trimmed)),
      );
    }
    return [...list].sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [data, filter, query]);

  const sections = useMemo(() => {
    const byMonth = new Map<string, typeof sessions>();
    for (const session of sessions) {
      const month = session.date.slice(0, 7);
      const bucket = byMonth.get(month) ?? [];
      bucket.push(session);
      byMonth.set(month, bucket);
    }
    return [...byMonth.entries()].map(([key, data_]) => ({
      title: `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`,
      totalVolume: data_.reduce(
        (sum, s) =>
          sum +
          s.exercises.reduce(
            (acc, e) =>
              acc +
              e.sets
                .filter(isCompletedSet)
                .reduce((a, set) => a + set.weight * set.reps, 0),
            0,
          ),
        0,
      ),
      data: data_,
    }));
  }, [sessions]);

  const today = todayKey();

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.surface}}>
      <TopAppBar title="History" large />

      <SectionList
        sections={sections}
        keyExtractor={item => item.id}
        contentContainerStyle={{paddingBottom: insets.bottom + 96, paddingTop: 4}}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <View style={{paddingHorizontal: 16, paddingBottom: 8, gap: 10}}>
            <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
              <Chip
                label="All"
                selected={filter === 'all'}
                onPress={() => setFilter('all')}
              />
              <Chip
                label="With PRs"
                icon="emoji-events"
                selected={filter === 'prs'}
                onPress={() => setFilter('prs')}
              />
            </View>
            {sessions.length === 0 ? (
              <Card>
                <View style={{alignItems: 'center', gap: 8, paddingVertical: 12}}>
                  <Icon name="history" size={24} color={theme.colors.onSurfaceVariant} />
                  <AppText variant="bodyLarge" color={theme.colors.onSurface}>
                    No workouts match
                  </AppText>
                  <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant} center>
                    Finish a session and it will be archived here automatically.
                  </AppText>
                </View>
              </Card>
            ) : null}
          </View>
        }
        renderSectionHeader={({section}) => (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 20,
              paddingTop: 18,
              paddingBottom: 8,
            }}>
            <AppText variant="titleSmall" color={theme.colors.primary}>
              {section.title}
            </AppText>
            <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
              {section.data.length} {pluralize(section.data.length, 'workout')}
            </AppText>
          </View>
        )}
        renderItem={({item}) => (
          <View style={{paddingHorizontal: 16, paddingBottom: 8}}>
            <HistoryRow
              session={item}
              today={today}
              prCount={personalRecordsOn(data, item)}
              onPress={() => navigation.navigate('Summary', {sessionId: item.id})}
            />
          </View>
        )}
      />
    </View>
  );
}

function HistoryRow({
  session,
  today,
  prCount,
  onPress,
}: {
  session: import('../types/workout').WorkoutSession;
  today: string;
  prCount: number;
  onPress: () => void;
}) {
  const theme = useTheme();
  const progress = sessionProgress(session);
  const reps = calculateTotalReps(session.exercises.flatMap(e => e.sets));
  const duration = session.durationSeconds ?? 0;

  return (
    <PressableSurface
      onPress={onPress}
      backgroundColor={theme.colors.surfaceContainerLow}
      borderRadius={theme.shape.large}
      borderWidth={1}
      borderColor={theme.colors.outlineVariant}
      accessibilityRole="button"
      accessibilityLabel={`${session.templateName} on ${session.date}`}
      style={{padding: 16, gap: 8}}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
        <View style={{flex: 1, gap: 2}}>
          <AppText variant="titleSmall" color={theme.colors.onSurface} numberOfLines={1}>
            {session.templateName}
          </AppText>
          <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
            {formatDayAndDate(session.date)}
            {session.date === today ? ' · today' : ''}
          </AppText>
        </View>
        {prCount > 0 ? <Chip label={`${prCount} PR`} icon="emoji-events" tone="primary" /> : null}
      </View>

      <View style={{flexDirection: 'row', gap: 14, flexWrap: 'wrap'}}>
        <Meta icon="check" text={`${progress.completedSets}/${progress.totalSets} sets`} />
        <Meta icon="repeat" text={`${reps} reps`} />
        <Meta icon="timer" text={formatDuration(duration)} />
      </View>

      <View style={{flexDirection: 'row', gap: 6, flexWrap: 'wrap'}}>
        {session.exercises
          .filter(e => e.sets.some(isCompletedSet))
          .slice(0, 3)
          .map(exercise => (
            <Chip key={exercise.id} label={exercise.name} />
          ))}
        {session.exercises.length > 3 ? (
          <Chip label={`+${session.exercises.length - 3}`} />
        ) : null}
      </View>
    </PressableSurface>
  );
}

function Meta({icon, text}: {icon: Parameters<typeof Icon>[0]['name']; text: string}) {
  const theme = useTheme();
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 5}}>
      <Icon name={icon} size={14} color={theme.colors.onSurfaceVariant} />
      <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
        {text}
      </AppText>
    </View>
  );
}

/** Compact month picker used by the stats screen. */
export function useMonthOptions() {
  return useMemo(() => {
    const now = new Date();
    return Array.from({length: 12}, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return {key, label: `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`};
    });
  }, []);
}
