import { View } from 'react-native';
import { useTheme } from '../../src/theme';
import { Text } from '../../src/ui';

export default function TodayScreen() {
  const { colors } = useTheme();
  return (
    <View
      style={{ flex: 1, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text variant="title">Today</Text>
    </View>
  );
}
