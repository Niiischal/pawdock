import React from 'react';
import {
  TouchableOpacity,
  TouchableOpacityProps,
  ActivityIndicator,
  StyleSheet,
  View,
} from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends TouchableOpacityProps {
  label: string;
  variant?: ButtonVariant;
  loading?: boolean;
  fullWidth?: boolean;
}

export function Button({
  label,
  variant = 'primary',
  loading = false,
  fullWidth = false,
  disabled,
  style,
  ...props
}: ButtonProps) {
  const { colors, radius, spacing } = useTheme();

  const styles = StyleSheet.create({
    base: {
      height: 50,
      borderRadius: radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing[6],
      flexDirection: 'row',
      gap: spacing[2],
      alignSelf: fullWidth ? 'stretch' : 'flex-start',
      opacity: disabled || loading ? 0.5 : 1,
    },
    primary: { backgroundColor: colors.brand },
    secondary: {
      backgroundColor: colors.brandSoft,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    ghost: { backgroundColor: 'transparent' },
    danger: {
      backgroundColor: colors.dangerSoft,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.danger,
    },
  });

  const textColor =
    variant === 'primary' ? 'onBrand' : variant === 'danger' ? 'danger' : 'brand';

  return (
    <TouchableOpacity
      style={[styles.base, styles[variant], style]}
      disabled={disabled || loading}
      activeOpacity={0.75}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.onBrand : colors.brand} />
      ) : (
        <Text variant="label" color={textColor}>
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
}
