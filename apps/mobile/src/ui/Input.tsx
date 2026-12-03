import React, { useState } from 'react';
import { TextInput, TextInputProps, View, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, style, ...props }: InputProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={{ gap: spacing[1] }}>
      {label && (
        <Text variant="label" color="inkMuted">
          {label}
        </Text>
      )}
      <TextInput
        style={[
          {
            height: 50,
            borderRadius: radius.md,
            borderWidth: focused ? 1.5 : StyleSheet.hairlineWidth,
            borderColor: error ? colors.danger : focused ? colors.brand : colors.border,
            backgroundColor: colors.surfaceMuted,
            paddingHorizontal: spacing[4],
            color: colors.ink,
            ...typography.body,
          },
          style,
        ]}
        placeholderTextColor={colors.inkMuted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...props}
      />
      {error && (
        <Text variant="caption" color="danger">
          {error}
        </Text>
      )}
      {hint && !error && (
        <Text variant="caption" color="inkMuted">
          {hint}
        </Text>
      )}
    </View>
  );
}
