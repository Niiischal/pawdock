import React from 'react';
import { TouchableOpacity, TouchableOpacityProps, StyleSheet } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

interface ChipProps extends TouchableOpacityProps {
  label: string;
  selected?: boolean;
}

export function Chip({ label, selected = false, style, ...props }: ChipProps) {
  const { colors, radius, spacing } = useTheme();
  return (
    <TouchableOpacity
      style={[
        {
          paddingVertical: spacing[2],
          paddingHorizontal: spacing[3],
          borderRadius: radius.full,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: selected ? colors.brand : colors.border,
          backgroundColor: selected ? colors.brandSoft : colors.surfaceMuted,
        },
        style,
      ]}
      activeOpacity={0.7}
      {...props}
    >
      <Text variant="label" color={selected ? 'brand' : 'inkMuted'}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}
