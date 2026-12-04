import React from 'react';
import { TouchableOpacity, TouchableOpacityProps, View } from 'react-native';
import { useTheme } from '../theme';
import { Text } from './Text';

type ColorKey = 'ink' | 'inkMuted' | 'brand' | 'onBrand' | 'accent' | 'success' | 'warning' | 'danger';

interface ListRowProps extends TouchableOpacityProps {
  title: string;
  titleColor?: ColorKey;
  subtitle?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  showChevron?: boolean;
}

export function ListRow({
  title,
  titleColor = 'ink',
  subtitle,
  left,
  right,
  showChevron: _showChevron = false,
  style,
  ...props
}: ListRowProps) {
  const { spacing } = useTheme();
  return (
    <TouchableOpacity
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: spacing[3],
          paddingHorizontal: spacing[4],
          gap: spacing[3],
          minHeight: 44,
        },
        style,
      ]}
      activeOpacity={0.6}
      {...props}
    >
      {left}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="body" color={titleColor}>{title}</Text>
        {subtitle && (
          <Text variant="caption" color="inkMuted">
            {subtitle}
          </Text>
        )}
      </View>
      {right}
    </TouchableOpacity>
  );
}
