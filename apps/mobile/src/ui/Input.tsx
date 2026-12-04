import React, { useState } from 'react';
import { TextInput, TextInputProps, View, TouchableOpacity, StyleSheet } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, style, secureTextEntry, ...props }: InputProps) {
  const { colors, radius, spacing, typography, buttonHeight } = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(secureTextEntry ?? false);

  // Pull maxFontSizeMultiplier out of typography so it's passed as a prop,
  // not as a style value where React Native ignores it.
  const { maxFontSizeMultiplier, lineHeight: _lineHeight, ...textStyle } = typography.body;
  // lineHeight is intentionally excluded from TextInput styles — it causes
  // vertical misalignment on iOS when combined with a fixed height.

  return (
    <View style={[{ gap: spacing[1] }, style]}>
      {label && (
        <Text variant="label" color="inkMuted">
          {label}
        </Text>
      )}
      <View>
        <TextInput
          style={[
            {
              height: buttonHeight,
              borderRadius: radius.md,
              borderWidth: focused || error ? 1.5 : StyleSheet.hairlineWidth,
              borderColor: error ? colors.danger : focused ? colors.brand : colors.border,
              backgroundColor: colors.surfaceMuted,
              paddingHorizontal: spacing[4],
              paddingRight: secureTextEntry ? 48 : spacing[4],
              color: colors.ink,
              ...textStyle,
            },
          ]}
          placeholderTextColor={colors.inkMuted}
          maxFontSizeMultiplier={maxFontSizeMultiplier}
          secureTextEntry={secureTextEntry ? hidden : false}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...props}
        />
        {secureTextEntry && (
          <TouchableOpacity
            onPress={() => setHidden((h) => !h)}
            style={styles.eyeBtn}
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            {hidden
              ? <Eye size={18} color={colors.inkMuted} strokeWidth={1.75} />
              : <EyeOff size={18} color={colors.inkMuted} strokeWidth={1.75} />
            }
          </TouchableOpacity>
        )}
      </View>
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

const styles = StyleSheet.create({
  eyeBtn: {
    position: 'absolute',
    right: 14,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    width: 44,
    alignItems: 'center',
  },
});
