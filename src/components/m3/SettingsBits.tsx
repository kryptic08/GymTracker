import React from 'react';
import {StyleProp, View, ViewStyle} from 'react-native';

import {useTheme} from '../../theme/ThemeProvider';
import {AppText} from './AppText';
import {PressableSurface} from './Surface';
import {Divider} from './Surface';

export type RadioOption<T extends string> = {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
};

/**
 * Radio group. Implemented as a list of rows rather than a native `RadioButton`
 * so the whole row is one 48dp touch target and the current choice is stated in
 * words, not only by a filled circle.
 */
export function RadioGroup<T extends string>({
  label,
  value,
  onChange,
  options,
  style,
}: {
  label?: string;
  value: T;
  onChange: (value: T) => void;
  options: RadioOption<T>[];
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <View style={[{gap: 4}, style]}>
      {label ? (
        <AppText variant="labelMedium" color={theme.colors.onSurfaceVariant}>
          {label}
        </AppText>
      ) : null}
      <View>
        {options.map((option, index) => {
          const active = option.value === value;
          return (
            <View key={option.value}>
              {index > 0 ? <Divider inset={0} /> : null}
              <PressableSurface
                onPress={() => !option.disabled && onChange(option.value)}
                disabled={option.disabled}
                backgroundColor="transparent"
                borderless
                accessibilityRole="radio"
                accessibilityLabel={option.label}
                accessibilityState={{selected: active, disabled: option.disabled}}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 14,
                  minHeight: 52,
                  paddingVertical: 8,
                }}>
                <View
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    borderWidth: 2,
                    borderColor: active ? theme.colors.primary : theme.colors.onSurfaceVariant,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  {active ? (
                    <View
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 5,
                        backgroundColor: theme.colors.primary,
                      }}
                    />
                  ) : null}
                </View>
                <View style={{flex: 1, gap: 2}}>
                  <AppText
                    variant="bodyLarge"
                    color={active ? theme.colors.onSurface : theme.colors.onSurface}>
                    {option.label}
                  </AppText>
                  {option.description ? (
                    <AppText variant="bodySmall" color={theme.colors.onSurfaceVariant}>
                      {option.description}
                    </AppText>
                  ) : null}
                </View>
              </PressableSurface>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Multi-select chip row used for muscle groups and similar tag sets. */
export function ChoiceChips<T extends string>({
  values,
  onChange,
  options,
  allowEmpty = true,
}: {
  values: T[];
  onChange: (values: T[]) => void;
  options: {value: T; label: string}[];
  allowEmpty?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
      {options.map(option => {
        const active = values.includes(option.value);
        const disabled = !allowEmpty && values.length === 1 && active;
        return (
          <PressableSurface
            key={option.value}
            onPress={() => !disabled && onChange(active ? values.filter(v => v !== option.value) : [...values, option.value])}
            disabled={disabled}
            backgroundColor={active ? theme.colors.secondaryContainer : 'transparent'}
            borderWidth={1}
            borderColor={active ? 'transparent' : theme.colors.outlineVariant}
            borderRadius={theme.shape.small}
            borderless={false}
            accessibilityRole="checkbox"
            accessibilityLabel={option.label}
            accessibilityState={{checked: active, disabled}}>
            <AppText
              variant="labelLarge"
              color={active ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant}>
              {option.label}
            </AppText>
          </PressableSurface>
        );
      })}
    </View>
  );
}
