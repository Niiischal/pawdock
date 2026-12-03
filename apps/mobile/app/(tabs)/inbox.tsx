import { View } from 'react-native';
import { useTheme } from '../../src/theme';
import { Text } from '../../src/ui';

export default function InboxScreen() {
  const { colors } = useTheme();
  return (
    <View
      style={{ flex: 1, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text variant="title">Inbox</Text>
    </View>
  );
}
