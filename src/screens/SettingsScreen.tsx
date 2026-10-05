import React, {useCallback, useState} from 'react';
import {ScrollView, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {typeStyle, useTheme} from '../theme/ThemeProvider';
import {Icon, IconName} from '../theme/Icon';
import {withAlpha} from '../theme/colorScheme';
import {AppText} from '../components/m3/AppText';
import {Button} from '../components/m3/Button';
import {NumberStepper, SegmentedButtons, SwitchRow, TextField} from '../components/m3/Inputs';
import {TopAppBar} from '../components/m3/NavigationBar';
import {Card, Divider} from '../components/m3/Surface';
import {Dialog, ListRow} from '../components/m3/Sheet';
import {useSnackbar} from '../components/m3/Snackbar';
import {useAppStore} from '../store/AppStore';
import {ThemeMode, WeightUnit} from '../types/workout';
import {formatRestTime, pluralize} from '../utils/dateUtils';
import {convert, otherUnit, unitLabel} from '../utils/weightUtils';
import {nativeFeedback} from '../native';
import {Counts, exportBackup, importBackup} from '../storage/backup';
import {AppData} from '../types/workout';
import {ScreenNav} from '../navigation/types';

export function SettingsScreen({navigation}: {navigation: ScreenNav}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const {data, actions} = useAppStore();
  const snackbar = useSnackbar();
  const settings = data.settings;

  const [resetOpen, setResetOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<{
    data: AppData;
    counts: Counts;
  } | null>(null);
  const [bodyWeightDraft, setBodyWeightDraft] = useState('');
  const [ageDraft, setAgeDraft] = useState('');
  const [busy, setBusy] = useState(false);

  const update = useCallback(
    (patch: Parameters<typeof actions.updateSettings>[0]) => actions.updateSettings(patch),
    [actions],
  );

  const onBodyWeightBlur = useCallback(() => {
    const value = Number(bodyWeightDraft);
    if (bodyWeightDraft.trim() === '' || !Number.isFinite(value) || value <= 0) {
      setBodyWeightDraft(settings.bodyWeight != null ? String(settings.bodyWeight) : '');
      return;
    }
    const kg = convert(value, settings.bodyWeightUnit, 'kg');
    update({bodyWeight: Number(kg.toFixed(1))});
    snackbar.show({message: 'Body weight saved'});
  }, [bodyWeightDraft, settings.bodyWeight, settings.bodyWeightUnit, update, snackbar]);

  const onExport = useCallback(async () => {
    setBusy(true);
    try {
      const result = await exportBackup(data);
      snackbar.show({message: result});
    } catch (error) {
      snackbar.show({message: `Export failed: ${(error as Error).message}`});
    } finally {
      setBusy(false);
    }
  }, [data, snackbar]);

  // Two steps on purpose: the file is parsed and validated first, then the user is
  // shown exactly what is about to replace their data before anything is written.
  const onPickImport = useCallback(async () => {
    setBusy(true);
    try {
      const result = await importBackup();
      if (result.status === 'cancelled') {
        return;
      }
      if (result.status === 'invalid') {
        snackbar.show({message: result.reason});
        return;
      }
      setImportOpen(false);
      setPendingImport({data: result.data, counts: result.counts});
    } catch (error) {
      snackbar.show({message: `Import failed: ${(error as Error).message}`});
    } finally {
      setBusy(false);
    }
  }, [snackbar]);

  return (
    <View style={{flex: 1, backgroundColor: theme.colors.surface}}>
      <TopAppBar title="Settings" large />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{paddingBottom: insets.bottom + 96}}>
        {/* Profile */}
        <Section title="Profile" />
        <View style={{paddingHorizontal: 20, gap: 10}}>
          <TextField
            label="Your name"
            value={settings.profileName}
            onChangeText={profileName => update({profileName})}
            placeholder="Alex"
            autoCapitalize="words"
            accessibilityLabel="Your name, used to greet you on the home screen"
          />
        </View>

        {/* Appearance */}
        <Section title="Appearance" />
        <View style={{paddingHorizontal: 20}}>
          <Card>
            <View style={{padding: 16, gap: 14}}>
              <SegmentedButtons
                options={[
                  {value: 'system', label: 'System', icon: 'contrast'},
                  {value: 'light', label: 'Light', icon: 'light-mode'},
                  {value: 'dark', label: 'Dark', icon: 'dark-mode'},
                ]}
                value={settings.themeMode}
                onChange={(themeMode: ThemeMode) => update({themeMode})}
              />
              <SwitchRow
                title="Material You colours"
                subtitle="Match the colours of your wallpaper on Android 12 and newer"
                icon="contrast"
                value={settings.dynamicColor}
                onValueChange={dynamicColor => update({dynamicColor})}
              />
              <View
                style={{
                  flexDirection: 'row',
                  gap: 8,
                  padding: 12,
                  borderRadius: theme.shape.medium,
                  backgroundColor: theme.colors.surfaceContainerHighest,
                }}>
                {(
                  [
                    'primary',
                    'secondary',
                    'tertiary',
                    'error',
                    'primaryContainer',
                    'surfaceContainerHighest',
                  ] as const
                ).map(role => (
                  <View
                    key={role}
                    style={{
                      flex: 1,
                      height: 36,
                      borderRadius: 10,
                      backgroundColor: theme.colors[role],
                      borderWidth: 1,
                      borderColor: withAlpha(theme.colors.onSurface, 0.12),
                    }}
                  />
                ))}
              </View>
              <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
                Without Material You the app falls back to the official Material 3
                baseline palette, so every role stays legible.
              </AppText>
            </View>
          </Card>
        </View>

        {/* Units and body */}
        <Section title="Units and body" />
        <View style={{paddingHorizontal: 20, gap: 12}}>
          <Card>
            <View style={{padding: 16, gap: 14}}>
              <SegmentedButtons
                options={[
                  {value: 'kg', label: 'Kilograms'},
                  {value: 'lb', label: 'Pounds'},
                ]}
                value={settings.preferredUnit}
                onChange={(preferredUnit: WeightUnit) => update({preferredUnit})}
              />
              <View style={{flexDirection: 'row', gap: 12}}>
                <TextField
                  label="Body weight"
                  keyboardType="decimal-pad"
                  value={bodyWeightDraft}
                  onChangeText={setBodyWeightDraft}
                  onBlur={onBodyWeightBlur}
                  placeholder="—"
                  trailing={
                    <AppText variant="labelLarge" color={theme.colors.onSurfaceVariant}>
                      {unitLabel(settings.bodyWeightUnit)}
                    </AppText>
                  }
                  style={{flex: 1}}
                />
                <Button
                  label={unitLabel(otherUnit(settings.bodyWeightUnit)).toUpperCase()}
                  variant="tonal"
                  onPress={() =>
                    update({
                      bodyWeightUnit: otherUnit(settings.bodyWeightUnit),
                    })
                  }
                />
              </View>
              <TextField
                label="Age"
                keyboardType="number-pad"
                value={ageDraft}
                onChangeText={setAgeDraft}
                onBlur={() => {
                  const value = Number(ageDraft);
                  if (ageDraft.trim() === '' || !Number.isFinite(value)) {
                    update({age: undefined});
                    setAgeDraft('');
                    return;
                  }
                  update({age: Math.min(120, Math.max(10, Math.round(value)))});
                }}
                placeholder="Optional — improves the calorie estimate"
                style={{flex: 1}}
              />
            </View>
          </Card>
        </View>

        {/* Training defaults */}
        <Section title="Training defaults" subtitle="Applied to new sessions" />
        <View style={{paddingHorizontal: 20}}>
          <Card>
            <View style={{padding: 16, gap: 14}}>
              <View style={{flexDirection: 'row', gap: 12}}>
                <NumberStepper
                  label="SETS"
                  value={settings.defaultSets}
                  min={1}
                  max={12}
                  onChange={defaultSets => update({defaultSets})}
                  width={110}
                />
                <NumberStepper
                  label="REST"
                  value={settings.defaultRestSeconds}
                  step={15}
                  min={0}
                  max={600}
                  suffix="s"
                  onChange={defaultRestSeconds => update({defaultRestSeconds})}
                  width={120}
                />
              </View>
              <View style={{flexDirection: 'row', gap: 12}}>
                <NumberStepper
                  label="TARGET REPS MIN"
                  value={settings.targetRepsMin}
                  min={1}
                  max={30}
                  onChange={targetRepsMin =>
                    update({targetRepsMin: Math.min(targetRepsMin, settings.targetRepsMax)})
                  }
                  width={140}
                />
                <NumberStepper
                  label="TARGET REPS MAX"
                  value={settings.targetRepsMax}
                  min={1}
                  max={50}
                  onChange={targetRepsMax =>
                    update({targetRepsMax: Math.max(targetRepsMax, settings.targetRepsMin)})
                  }
                  width={140}
                />
              </View>
              <TextField
                label="Your training rules"
                value={settings.trainingRules}
                onChangeText={trainingRules => update({trainingRules})}
                multiline
                placeholder="e.g. No sets below 80% of 1RM. Last heavy set of every exercise is taken to failure."
                style={{minHeight: 90}}
              />
            </View>
          </Card>
        </View>

        {/* Rest timer */}
        <Section title="Rest timer" />
        <View style={{paddingHorizontal: 20}}>
          <Card>
            <SwitchRow
              title="Start rest automatically"
              subtitle={`Begin a ${formatRestTime(settings.defaultRestSeconds)} rest when you tick a set`}
              icon="timer"
              value={settings.autoStartRest}
              onValueChange={autoStartRest => update({autoStartRest})}
            />
            <Divider inset={20} />
            <SwitchRow
              title="Sound"
              subtitle="A tone when the countdown ends"
              icon="volume-up"
              value={settings.soundEnabled}
              onValueChange={soundEnabled => {
                update({soundEnabled});
                if (soundEnabled) {
                  void nativeFeedback.beep();
                }
              }}
            />
            <Divider inset={20} />
            <SwitchRow
              title="Vibration"
              icon="vibration"
              value={settings.vibrateEnabled}
              onValueChange={vibrateEnabled => {
                update({vibrateEnabled});
                if (vibrateEnabled) {
                  void nativeFeedback.vibrate(30);
                }
              }}
            />
            <Divider inset={20} />
            <SwitchRow
              title="Notification when finished"
              subtitle="Alerts you even if the app is closed"
              icon="info"
              value={settings.notificationEnabled}
              onValueChange={notificationEnabled => update({notificationEnabled})}
            />
            <Divider inset={20} />
            <View style={{paddingHorizontal: 20, paddingVertical: 16, gap: 4}}>
              <NumberStepper
                label="COUNTDOWN WARNING"
                value={settings.countdownWarningSeconds}
                step={5}
                min={0}
                max={30}
                suffix="s"
                onChange={countdownWarningSeconds => update({countdownWarningSeconds})}
                width={140}
              />
              <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
                {settings.countdownWarningSeconds > 0
                  ? `A short beep ${pluralize(
                      settings.countdownWarningSeconds,
                      'second',
                    )} before the end.`
                  : 'No warning cue.'}
              </AppText>
            </View>
          </Card>
        </View>

        {/* Schedule and templates */}
        <Section title="Planning" />
        <View style={{paddingHorizontal: 20}}>
          <Card>
            <ListRow
              title="Weekly schedule"
              subtitle="Which template trains on which day"
              leading={<ScheduleLead />}
              onPress={() => navigation.navigate('Schedule')}
            />
            <Divider inset={16} />
            <ListRow
              title="Templates"
              subtitle={`${data.templates.length} saved`}
              leading={<TemplateLead />}
              onPress={() => navigation.navigate('Templates')}
            />
            <Divider inset={16} />
            <ListRow
              title="Exercise library"
              subtitle={`${data.exercises.length} exercises`}
              leading={<LibraryLead />}
              onPress={() => navigation.navigate('Library')}
            />
          </Card>
        </View>

        {/* Data */}
        <Section title="Your data" subtitle="Everything stays on this device" />
        <View style={{paddingHorizontal: 20, gap: 12}}>
          <Card>
            <ListRow
              title="Export a backup"
              subtitle="Share a JSON file you can keep or reinstall from"
              leading={<ExportLead />}
              onPress={onExport}
            />
            <Divider inset={16} />
            <ListRow
              title="Restore from a backup"
              subtitle="Replaces everything currently stored"
              leading={<ImportLead />}
              onPress={() => setImportOpen(true)}
            />
          </Card>
          <Card>
            <ListRow
              title="Reset to the starter data"
              subtitle="Deletes every workout you have logged"
              leading={<ResetLead />}
              onPress={() => setResetOpen(true)}
            />
          </Card>
        </View>

        <View style={{paddingHorizontal: 20, paddingTop: 20, gap: 6}}>
          <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
            werk works entirely offline. It has no account, no analytics and
            no network permission in release builds, so nothing leaves the device
            unless you export it yourself.
          </AppText>
          <AppText
            variant="bodySmall"
            color={theme.colors.onSurfaceVariant}
            onPress={() => navigation.navigate('About')}
            suppressHighlighting
            style={typeStyle(theme, 'bodySmall')}>
            About this app
          </AppText>
        </View>
      </ScrollView>

      <Dialog
        visible={resetOpen}
        onDismiss={() => setResetOpen(false)}
        title="Reset everything?"
        subtitle="All workouts, templates and custom exercises are deleted and the starter data is restored. This cannot be undone."
        confirmLabel="Reset"
        confirmDestructive
        onConfirm={async () => {
          setResetOpen(false);
          setBusy(true);
          try {
            await actions.resetToSeeds();
            snackbar.show({message: 'Starter data restored'});
          } finally {
            setBusy(false);
          }
        }}
      />

      <Dialog
        visible={importOpen}
        onDismiss={() => setImportOpen(false)}
        title="Restore from backup"
        subtitle="Pick a previously exported JSON file. It replaces all current data."
        confirmLabel="Choose file"
        confirmDestructive
        onConfirm={onPickImport}
      />

      <Dialog
        visible={Boolean(pendingImport)}
        onDismiss={() => setPendingImport(null)}
        title="Replace everything?"
        subtitle={
          pendingImport
            ? `This backup holds ${pendingImport.counts.sessions} workouts, ${pendingImport.counts.templates} templates and ${pendingImport.counts.exercises} exercises. They will replace what is on the device now.`
            : undefined
        }
        confirmLabel="Restore"
        confirmDestructive
        onConfirm={() => {
          if (pendingImport) {
            actions.replaceAll(pendingImport.data);
            setPendingImport(null);
            snackbar.show({message: 'Backup restored'});
          }
        }}
      />

      {busy ? (
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            alignItems: 'center',
            justifyContent: 'center',
          }}
          pointerEvents="none">
          <AppText variant="bodyMedium" color={theme.colors.onSurfaceVariant}>
            Working…
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

function Section({title, subtitle}: {title: string; subtitle?: string}) {
  const theme = useTheme();
  return (
    <View
      style={{
        paddingHorizontal: 20,
        paddingTop: 24,
        paddingBottom: 8,
        gap: 2,
      }}>
      <AppText variant="titleSmall" color={theme.colors.primary}>
        {title}
      </AppText>
      {subtitle ? (
        <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
          {subtitle}
        </AppText>
      ) : null}
    </View>
  );
}

function LeadIcon({name}: {name: IconName}) {
  const theme = useTheme();
  return (
    <View
      style={{
        width: 40,
        height: 40,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.secondaryContainer,
      }}>
      <Icon name={name} size={20} color={theme.colors.onSecondaryContainer} />
    </View>
  );
}

const ScheduleLead = () => <LeadIcon name="calendar" />;
const TemplateLead = () => <LeadIcon name="backup" />;
const LibraryLead = () => <LeadIcon name="fitness" />;
const ExportLead = () => <LeadIcon name="upload" />;
const ImportLead = () => <LeadIcon name="download" />;
const ResetLead = () => <LeadIcon name="restore" />;
