import { View } from 'react-native';
import { useTheme } from '../../src/theme';
import { Text } from '../../src/ui';

export default function SignInScreen() {
  const { colors } = useTheme();
  return (
    <View
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }}
    >
      <Text variant="title">Sign in</Text>
      <Text variant="body" color="inkMuted">
        Auth coming in task 5
      </Text>
    </View>
  );
}
