import React, {useMemo, useState} from 'react';
import {ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {useTheme} from '../theme/ThemeProvider';
import {AppText} from '../components/m3/AppText';
import {SegmentedButtons} from '../components/m3/Inputs';
import {TopAppBar} from '../components/m3/NavigationBar';
import {Card} from '../components/m3/Surface';
import {BarChart, ProgressStatRow, SectionHeader, StatCard, WeekdayHeat} from '../components/summary/Stats';
import {useAppStore} from '../store/AppStore';
import {completedSessions, personalRecordsOn} from '../store/selectors';
import {WEEKDAYS_MIN, diffDays, formatDuration, todayKey, weekdayOf} from '../utils/dateUtils';
import {calculateTotalReps, sessionProgress} from '../utils/calculations';
import {isCompletedSet} from '../utils/weightUtils';
import {ScreenNav} from '../navigation/types';

type Range = '4w' | '12w' | 'all';

const RANGE_DAYS: Record<Exclude<Range, 'all'>, number> = {'4w': 28, '12w': 84};

export function StatsScreen({navigation: _navigation}: {navigation: ScreenNav}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {data} = useAppStore();
  const [range, setRange] = useState<Range>('12w');
  const [metric, setMetric] = useState<'volume' | 'sets' | 'duration'>('volume');

  const all = useMemo(() => completedSessions(data), [data]);
  const today = todayKey();

  const inRange = useMemo(() => {
    if (range === 'all') {
      return all;
    }
    const window = RANGE_DAYS[range];
    return all.filter(s => {
      const delta = diffDays(today, s.date);
      return delta >= 0 && delta < window;
    });
  }, [all, range, today]);

  const totals = useMemo(() => {
    let sets = 0;
    let reps = 0;
    let seconds = 0;
    let volumeKg = 0;
    for (const s of inRange) {
      const p = sessionProgress(s);
      sets += p.completedSets;
      reps += calculateTotalReps(s.exercises.flatMap(e => e.sets));
      seconds += s.durationSeconds ?? 0;
      for (const exercise of s.exercises) {
        for (const set of exercise.sets.filter(isCompletedSet)) {
          volumeKg += set.weight * set.reps * (set.weightUnit === 'lb' ? 0.45359237 : 1);
        }
      }
    }
    return {sets, reps, seconds, volumeKg};
  }, [inRange]);

  const weekly = useMemo(() => {
    const buckets = new Map<string, {volume: number; sets: number; duration: number}>();
    const weeks = range === 'all' ? Math.max(4, Math.ceil(all.length / 3)) : RANGE_DAYS[range] / 7;
    const count = Math.min(26, Math.max(4, weeks));
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i * 7);
      const key = d.toISOString().slice(0, 10);
      buckets.set(key, {volume: 0, sets: 0, duration: 0});
    }
    for (const session of inRange) {
      const sessionTime = new Date(session.startedAt ?? `${session.date}T00:00:00`).getTime();
      let best: string | null = null;
      let bestDelta = Number.POSITIVE_INFINITY;
      for (const key of buckets.keys()) {
        const keyTime = new Date(`${key}T00:00:00`).getTime();
        const delta = Math.abs(sessionTime - keyTime);
        if (delta < bestDelta) {
          bestDelta = delta;
          best = key;
        }
      }
      if (!best) {
        continue;
      }
      const bucket = buckets.get(best)!;
      bucket.sets += sessionProgress(session).completedSets;
      bucket.duration += session.durationSeconds ?? 0;
      for (const exercise of session.exercises) {
        for (const set of exercise.sets.filter(isCompletedSet)) {
          bucket.volume += set.weight * set.reps * (set.weightUnit === 'lb' ? 0.45359237 : 1);
        }
      }
    }
    return [...buckets.entries()].map(([key, value]) => ({
      key,
      label: WEEKDAYS_MIN[weekdayOf(key)] ?? '',
      value:
        metric === 'volume' ? value.volume : metric === 'sets' ? value.sets : value.duration / 60,
    }));
  }, [inRange, range, all.length, metric]);

  const weekdaySets = useMemo(() => {
    const totals = [0, 0, 0, 0, 0, 0, 0];
    for (const session of inRange) {
      const day = weekdayOf(session.date);
      totals[day] += sessionProgress(session).completedSets;
    }
    return totals;
  }, [inRange]);

  const topExercises = useMemo(() => {
    const map = new Map<string, {sets: number; volume: number}>();
    for (const session of inRange) {
      for (const exercise of session.exercises) {
        const completed = exercise.sets.filter(isCompletedSet);
        if (completed.length === 0) {
          continue;
        }
        const entry = map.get(exercise.name) ?? {sets: 0, volume: 0};
        entry.sets += completed.length;
        for (const set of completed) {
          entry.volume += set.weight * set.reps * (set.weightUnit === 'lb' ? 0.45359237 : 1);
        }
        map.set(exercise.name, entry);
      }
    }
    return [...map.entries()]
      .sort((a, b) => b[1].volume - a[1].volume)
      .slice(0, 5)
      .map(([name, value]) => ({name, ...value}));
  }, [inRange]);

  const consistency = useMemo(() => {
    if (inRange.length === 0) {
      return 0;
    }
    const distinctDays = new Set(inRange.map(s => s.date)).size;
    return distinctDays / inRange.length;
  }, [inRange]);

  const prSessions = useMemo(
    () => inRange.filter(s => personalRecordsOn(data, s) > 0).length,
    [inRange, data],
  );

  const rangeLabel =
    range === 'all' ? 'All time' : `Last ${RANGE_DAYS[range] / 7} weeks`;

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.surface}}>
      <TopAppBar title="Statistics" large />
      <ScrollView contentContainerStyle={{paddingBottom: insets.bottom + 96}}>
        <View style={{paddingHorizontal: 20, paddingTop: 4, gap: 12}}>
          <SegmentedButtons
            options={[
              {value: '4w', label: '4 weeks'},
              {value: '12w', label: '12 weeks'},
              {value: 'all', label: 'All time'},
            ]}
            value={range}
            onChange={setRange}
          />
        </View>

        <View style={{paddingHorizontal: 20, gap: 10}}>
          <View style={{flexDirection: 'row', gap: 10}}>
            <StatCard label="Workouts" value={String(inRange.length)} icon="calendar-today" />
            <StatCard label="Sets" value={String(totals.sets)} icon="fitness" />
            <StatCard label="PR days" value={String(prSessions)} icon="emoji-events" />
          </View>
          <View style={{flexDirection: 'row', gap: 10}}>
            <StatCard
              label="Total volume"
              value={compact(totals.volumeKg)}
              unit="kg"
              icon="scale"
            />
            <StatCard
              label="Time under tension"
              value={formatDuration(totals.seconds)}
              icon="timer"
            />
            <StatCard label="Total reps" value={String(totals.reps)} icon="repeat" />
          </View>
        </View>

        <SectionHeader title="Weekly trend" subtitle={rangeLabel} />
        <View style={{paddingHorizontal: 20, gap: 12}}>
          <SegmentedButtons
            dense
            options={[
              {value: 'volume', label: 'Volume'},
              {value: 'sets', label: 'Sets'},
              {value: 'duration', label: 'Time'},
            ]}
            value={metric}
            onChange={setMetric}
          />
          <Card>
            {inRange.length === 0 ? (
              <AppText variant="bodyMedium" color={theme.colors.onSurfaceVariant} center>
                No workouts in this range yet.
              </AppText>
            ) : (
              <BarChart
                data={weekly}
                formatValue={value =>
                  metric === 'duration' ? `${Math.round(value)}m` : compact(value)
                }
              />
            )}
          </Card>
        </View>

        <SectionHeader title="When you train" subtitle="Sets per weekday" />
        <View style={{paddingHorizontal: 20}}>
          <Card>
            <WeekdayHeat values={weekdaySets} labels={[...WEEKDAYS_MIN]} />
          </Card>
        </View>

        <SectionHeader title="Most trained" subtitle="By total volume" />
        <View style={{paddingHorizontal: 20, gap: 4}}>
          <Card>
            {topExercises.length === 0 ? (
              <AppText variant="bodyMedium" color={theme.colors.onSurfaceVariant}>
                Nothing logged in this range.
              </AppText>
            ) : (
              topExercises.map(item => (
                <ProgressStatRow
                  key={item.name}
                  label={item.name}
                  caption={`${item.sets} sets`}
                  ratio={item.volume / (topExercises[0].volume || 1)}
                  trailing={`${compact(item.volume)} kg`}
                />
              ))
            )}
          </Card>
        </View>

        <SectionHeader title="Consistency" />
        <View style={{paddingHorizontal: 20}}>
          <Card>
            <View style={{gap: 8}}>
              <AppText variant="bodyLarge" color={theme.colors.onSurface}>
                {Math.round(consistency * 100)}% of workouts land on a single day
              </AppText>
              <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
                A streak broken by a rest day is normal. What matters is coming back
                the next scheduled session.
              </AppText>
            </View>
          </Card>
        </View>

        <View style={{paddingHorizontal: 20, paddingTop: 16}}>
          <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
            Volume is converted to kilograms when a session mixes kg and lb. Trends
            describe completed sets only.
          </AppText>
        </View>
      </ScrollView>
    </View>
  );
}

function compact(value: number): string {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}k`;
  }
  return String(Math.round(value));
}
