import { View, ViewStyle } from 'react-native';
import { useTheme } from '../../theme';

interface StepBarProps {
  total: number;
  current: number; // 1-based
  style?: ViewStyle;
}

export function StepBar({ total, current, style }: StepBarProps) {
  const { colors, radius } = useTheme();
  return (
    <View style={[{ flexDirection: 'row', gap: 6 }, style]}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            height: 4,
            borderRadius: radius.full,
            backgroundColor: i < current ? colors.brand : colors.border,
          }}
        />
      ))}
    </View>
  );
}
