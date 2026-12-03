import React from 'react';
import { Text as RNText, TextProps as RNTextProps } from 'react-native';
import { useTheme } from '../theme';

type Variant = 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption';
type ColorKey = 'ink' | 'inkMuted' | 'brand' | 'onBrand' | 'accent' | 'success' | 'warning' | 'danger';

interface TextProps extends RNTextProps {
  variant?: Variant;
  color?: ColorKey;
}

export function Text({ variant = 'body', color = 'ink', style, ...props }: TextProps) {
  const { colors, typography } = useTheme();
  return (
    <RNText
      style={[typography[variant], { color: colors[color] }, style]}
      {...props}
    />
  );
}
