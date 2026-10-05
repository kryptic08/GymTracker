import React, {useCallback, useMemo, useState} from 'react';
import {ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {useTheme} from '../theme/ThemeProvider';
import {AppText} from '../components/m3/AppText';
import {Button, ButtonRow, IconButton} from '../components/m3/Button';
import {Chip, NumberStepper, TextField} from '../components/m3/Inputs';
import {TopAppBar} from '../components/m3/NavigationBar';
import {Card, Divider} from '../components/m3/Surface';
import {Dialog, ListRow, Sheet} from '../components/m3/Sheet';
import {useSnackbar} from '../components/m3/Snackbar';
import {useAppStore} from '../store/AppStore';
import {Exercise, TemplateExercise, WorkoutTemplate} from '../types/workout';
import {createId} from '../utils/id';
import {formatRestTime, pluralize} from '../utils/dateUtils';
import {ScreenNav} from '../navigation/types';

export function TemplatesScreen({navigation}: {navigation: ScreenNav}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {data, actions} = useAppStore();
  const snackbar = useSnackbar();
  const [editing, setEditing] = useState<WorkoutTemplate | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkoutTemplate | null>(null);

  const onCreate = useCallback(() => {
    const now = new Date().toISOString();
    const template: WorkoutTemplate = {
      id: createId('tpl'),
      name: 'New template',
      muscleSummary: [],
      exercises: [],
      createdAt: now,
      updatedAt: now,
    };
    actions.upsertTemplate(template);
    setEditing(template);
  }, [actions]);

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.surface}}>
      <TopAppBar
        title="Templates"
        onBack={navigation.canGoBack?.() ? navigation.goBack : undefined}
        actions={[{icon: 'add', label: 'New template', onPress: onCreate}]}
      />
      <ScrollView contentContainerStyle={{paddingBottom: insets.bottom + 96, padding: 16, gap: 12}}>
        {data.templates.length === 0 ? (
          <Card>
            <View style={{alignItems: 'center', gap: 10, paddingVertical: 16}}>
              <AppText variant="bodyLarge" color={theme.colors.onSurface}>
                No templates yet
              </AppText>
              <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant} center>
                A template is a reusable workout: the exercises, set counts and rest
                targets you want on that day.
              </AppText>
              <Button label="Create template" icon="add" onPress={onCreate} />
            </View>
          </Card>
        ) : null}

        {data.templates.map(template => {
          const sets = template.exercises.reduce((sum, e) => sum + e.sets, 0);
          return (
            <Card key={template.id}>
              <View style={{gap: 10}}>
                <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                  <View style={{flex: 1, gap: 2}}>
                    <AppText variant="titleMedium" color={theme.colors.onSurface}>
                      {template.name}
                    </AppText>
                    <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
                      {template.exercises.length}{' '}
                      {pluralize(template.exercises.length, 'exercise')} · {sets}{' '}
                      {pluralize(sets, 'set')}
                      {template.muscleSummary.length
                        ? ` · ${template.muscleSummary.join(', ')}`
                        : ''}
                    </AppText>
                  </View>
                  <IconButton
                    icon="edit"
                    accessibilityLabel={`Edit ${template.name}`}
                    onPress={() => setEditing(template)}
                  />
                  <IconButton
                    icon="delete"
                    accessibilityLabel={`Delete ${template.name}`}
                    onPress={() => setDeleteTarget(template)}
                  />
                </View>

                {template.exercises.length > 0 ? (
                  <>
                    <Divider />
                    {template.exercises.slice(0, 4).map(entry => {
                      const exercise = data.exercises.find(e => e.id === entry.exerciseId);
                      return (
                        <View
                          key={entry.id}
                          style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
                          <AppText
                            variant="bodyMedium"
                            color={theme.colors.onSurface}
                            numberOfLines={1}
                            style={{flex: 1}}>
                            {exercise?.name ?? 'Removed exercise'}
                          </AppText>
                          <AppText variant="labelMedium" color={theme.colors.onSurfaceVariant}>
                            {entry.sets}× · {formatRestTime(entry.restSeconds)}
                          </AppText>
                        </View>
                      );
                    })}
                    {template.exercises.length > 4 ? (
                      <AppText variant="labelSmall" color={theme.colors.onSurfaceVariant}>
                        +{template.exercises.length - 4} more
                      </AppText>
                    ) : null}
                  </>
                ) : null}
              </View>
            </Card>
          );
        })}

        <Button label="New template" icon="add" variant="tonal" onPress={onCreate} />
      </ScrollView>

      <TemplateEditor
        template={editing}
        onClose={() => setEditing(null)}
        onSave={template => {
          actions.upsertTemplate(template);
          setEditing(null);
          snackbar.show({message: `${template.name} saved`});
        }}
      />

      <Dialog
        visible={Boolean(deleteTarget)}
        onDismiss={() => setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name ?? 'template'}?`}
        subtitle="Logged workouts are unaffected. This only removes the reusable template."
        confirmLabel="Delete"
        confirmDestructive
        onConfirm={() => {
          if (deleteTarget) {
            actions.removeTemplate(deleteTarget.id);
            snackbar.show({message: `${deleteTarget.name} deleted`});
          }
          setDeleteTarget(null);
        }}
      />
    </View>
  );
}

function TemplateEditor({
  template,
  onClose,
  onSave,
}: {
  template: WorkoutTemplate | null;
  onClose: () => void;
  onSave: (template: WorkoutTemplate) => void;
}) {
  const theme = useTheme();
  const {data} = useAppStore();
  const [draft, setDraft] = useState<WorkoutTemplate | null>(template);
  const [pickerOpen, setPickerOpen] = useState(false);

  React.useEffect(() => setDraft(template), [template]);

  const muscleOptions = useMemo(
    () =>
      [...new Set(data.exercises.map(e => e.muscleGroup).filter(Boolean))] as string[],
    [data.exercises],
  );

  if (!draft) {
    return null;
  }

  const patch = (next: Partial<WorkoutTemplate>) =>
    setDraft(current => (current ? {...current, ...next} : current));

  const patchEntry = (id: string, next: Partial<TemplateExercise>) =>
    setDraft(current =>
      current
        ? {
            ...current,
            exercises: current.exercises.map(entry =>
              entry.id === id ? {...entry, ...next} : entry,
            ),
          }
        : current,
    );

  const addExercise = (exercise: Exercise) => {
    setDraft(current =>
      current
        ? {
            ...current,
            exercises: [
              ...current.exercises,
              {
                id: createId('tex'),
                exerciseId: exercise.id,
                sets: exercise.defaultSets,
                restSeconds: exercise.defaultRestSeconds,
                defaultWeight: exercise.defaultWeight,
                defaultWeightUnit: exercise.defaultWeightUnit,
                order: current.exercises.length,
              },
            ],
          }
        : current,
    );
    setPickerOpen(false);
  };

  return (
    <Sheet
      visible={Boolean(template)}
      onDismiss={onClose}
      title="Edit template"
      position="bottom">
      <ScrollView style={{maxHeight: 420}} keyboardShouldPersistTaps="handled">
        <View style={{gap: 14}}>
          <TextField
            label="Name"
            value={draft.name}
            onChangeText={name => patch({name})}
          />

          {muscleOptions.length > 0 ? (
            <View style={{gap: 6}}>
              <AppText variant="labelMedium" color={theme.colors.onSurfaceVariant}>
                Muscle groups shown on cards
              </AppText>
              <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
                {muscleOptions.map(name => {
                  const active = draft.muscleSummary.includes(name);
                  return (
                    <Chip
                      key={name}
                      label={name}
                      selected={active}
                      onPress={() =>
                        patch({
                          muscleSummary: active
                            ? draft.muscleSummary.filter(m => m !== name)
                            : [...draft.muscleSummary, name],
                        })
                      }
                    />
                  );
                })}
              </View>
            </View>
          ) : null}

          <Divider />

          <View style={{gap: 10}}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
              <AppText
                variant="labelLarge"
                color={theme.colors.onSurfaceVariant}
                style={{flex: 1}}>
                Exercises ({draft.exercises.length})
              </AppText>
              <Button
                label="Add"
                icon="add"
                size="sm"
                variant="tonal"
                onPress={() => setPickerOpen(true)}
              />
            </View>

            {draft.exercises.length === 0 ? (
              <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
                Add the movements this workout should contain.
              </AppText>
            ) : null}

            {draft.exercises.map((entry, index) => {
              const exercise = data.exercises.find(e => e.id === entry.exerciseId);
              return (
                <View
                  key={entry.id}
                  style={{
                    gap: 8,
                    padding: 12,
                    borderRadius: theme.shape.medium,
                    backgroundColor: theme.colors.surfaceContainerHigh,
                  }}>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                    <AppText
                      variant="bodyLarge"
                      color={theme.colors.onSurface}
                      numberOfLines={1}
                      style={{flex: 1}}>
                      {exercise?.name ?? 'Removed exercise'}
                    </AppText>
                    <IconButton
                      icon="arrow-upward"
                      size={16}
                      accessibilityLabel="Move up"
                      disabled={index === 0}
                      onPress={() =>
                        patch({
                          exercises: reorder(draft.exercises, index, -1),
                        })
                      }
                    />
                    <IconButton
                      icon="arrow-downward"
                      size={16}
                      accessibilityLabel="Move down"
                      disabled={index === draft.exercises.length - 1}
                      onPress={() =>
                        patch({exercises: reorder(draft.exercises, index, 1)})
                      }
                    />
                    <IconButton
                      icon="delete"
                      size={16}
                      accessibilityLabel="Remove from template"
                      onPress={() =>
                        patch({
                          exercises: draft.exercises.filter(e => e.id !== entry.id),
                        })
                      }
                    />
                  </View>
                  <View style={{flexDirection: 'row', gap: 12}}>
                    <NumberStepper
                      label="SETS"
                      value={entry.sets}
                      min={1}
                      max={12}
                      onChange={sets => patchEntry(entry.id, {sets})}
                      width={110}
                    />
                    <NumberStepper
                      label="REST"
                      value={entry.restSeconds}
                      step={15}
                      min={0}
                      max={600}
                      suffix="s"
                      onChange={restSeconds => patchEntry(entry.id, {restSeconds})}
                      width={110}
                    />
                    <NumberStepper
                      label="LOAD"
                      step={2.5}
                      min={0}
                      max={500}
                      value={entry.defaultWeight ?? 0}
                      suffix={entry.defaultWeightUnit ?? data.settings.preferredUnit}
                      onChange={defaultWeight => patchEntry(entry.id, {defaultWeight})}
                      width={120}
                    />
                  </View>
                </View>
              );
            })}
          </View>

          <ButtonRow>
            <Button
              label="Cancel"
              variant="text"
              onPress={onClose}
              style={{flex: 1}}
            />
            <Button
              label="Save"
              icon="save"
              onPress={() => onSave({...draft, updatedAt: new Date().toISOString()})}
              style={{flex: 1}}
            />
          </ButtonRow>
        </View>
      </ScrollView>

      <Sheet
        visible={pickerOpen}
        onDismiss={() => setPickerOpen(false)}
        title="Add to template"
        position="bottom">
        <View style={{gap: 8, maxHeight: 380}}>
          {data.exercises.map(exercise => (
            <ListRow
              key={exercise.id}
              title={exercise.name}
              subtitle={exercise.muscleGroup}
              onPress={() => addExercise(exercise)}
              first={false}
            />
          ))}
        </View>
      </Sheet>
    </Sheet>
  );
}

function reorder<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const next = [...list];
  const target = index + direction;
  if (target < 0 || target >= next.length) {
    return list;
  }
  const [moved] = next.splice(index, 1);
  next.splice(target, 0, moved);
  return next;
}
