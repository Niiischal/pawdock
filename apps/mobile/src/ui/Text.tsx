import React from 'react';
import { Text as RNText, TextProps as RNTextProps } from 'react-native';
import { useTheme } from '../theme';

type Variant = 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption';
type ColorKey = 'ink' | 'inkMuted' | 'brand' | 'onBrand' | 'accent' | 'success' | 'warning' | 'danger';

interface TextProps extends RNTextProps {
  variant?: Variant;
  color?: ColorKey;
}

export function Text({ variant = 'body', color = 'ink', style, maxFontSizeMultiplier, ...props }: TextProps) {
  const { colors, typography } = useTheme();
  const { maxFontSizeMultiplier: tokenMax, ...textStyle } = typography[variant];
  return (
    <RNText
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? tokenMax}
      style={[textStyle, { color: colors[color] }, style]}
      {...props}
    />
  );
}
