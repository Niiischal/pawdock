import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../src/theme';
import { Text, Button, Card, Input, Chip, Avatar, ListRow } from '../src/ui';

export default function PreviewScreen() {
  const { colors, spacing } = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
      <ScrollView contentContainerStyle={{ padding: spacing[4], gap: spacing[6] }}>
        <Text variant="display">Typography</Text>
        <Text variant="title">Title — Figtree 600</Text>
        <Text variant="heading">Heading — Figtree 600</Text>
        <Text variant="body">Body — Figtree 400. The quick brown fox.</Text>
        <Text variant="label">Label — Figtree 500</Text>
        <Text variant="caption" color="inkMuted">
          Caption — muted
        </Text>

        <Text variant="heading">Buttons</Text>
        <View style={{ gap: spacing[3] }}>
          <Button label="Primary action" variant="primary" fullWidth />
          <Button label="Secondary action" variant="secondary" fullWidth />
          <Button label="Ghost action" variant="ghost" fullWidth />
          <Button label="Danger action" variant="danger" fullWidth />
          <Button label="Loading…" variant="primary" loading fullWidth />
          <Button label="Disabled" variant="primary" disabled fullWidth />
        </View>

        <Text variant="heading">Inputs</Text>
        <Input label="Pet name" placeholder="e.g. Max" />
        <Input label="With error" placeholder="…" error="This field is required" />
        <Input
          label="With hint"
          placeholder="…"
          hint="We'll use this to personalize reminders."
        />

        <Text variant="heading">Chips</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] }}>
          <Chip label="Dog" selected />
          <Chip label="Cat" />
          <Chip label="Feeding" selected />
          <Chip label="Walk" />
          <Chip label="Medication" />
        </View>

        <Text variant="heading">Avatars</Text>
        <View style={{ flexDirection: 'row', gap: spacing[3] }}>
          <Avatar name="Nischal" size={40} />
          <Avatar name="Sam" size={40} />
          <Avatar name="Alex" size={56} />
        </View>

        <Text variant="heading">Cards</Text>
        <Card>
          <Text variant="heading">Card title</Text>
          <Text variant="body" color="inkMuted">
            Card content with a border hairline, no shadow.
          </Text>
        </Card>

        <Text variant="heading">List rows</Text>
        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <ListRow
            title="Max"
            subtitle="Golden Retriever · 3y"
            left={<Avatar name="Max" size={36} />}
          />
          <View
            style={{
              height: 1,
              backgroundColor: colors.border,
              marginLeft: spacing[4] + 36 + spacing[3],
            }}
          />
          <ListRow
            title="Luna"
            subtitle="Domestic Cat · 2y"
            left={<Avatar name="Luna" size={36} />}
          />
        </Card>

        <View style={{ height: spacing[8] }} />
      </ScrollView>
    </SafeAreaView>
  );
}
