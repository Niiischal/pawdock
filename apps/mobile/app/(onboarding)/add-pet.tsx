import { useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  StyleSheet as RN,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Camera } from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { Text, Input, Button, Avatar } from '../../src/ui';
import {
  useOnboardingStore,
  defaultRoutinesForSpecies,
} from '../../src/features/onboarding/onboardingStore';
import { StepBar } from '../../src/features/onboarding/StepBar';

export default function AddPetScreen() {
  const { colors, spacing, radius } = useTheme();
  const router = useRouter();
  const store = useOnboardingStore();
  const [error, setError] = useState<string | null>(null);

  async function pickPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      store.setPetPhotoUri(result.assets[0].uri);
    }
  }

  function handleSpecies(s: 'dog' | 'cat') {
    store.setPetSpecies(s);
    // Always reset routines to species defaults when species changes
    store.setRoutines(defaultRoutinesForSpecies(s));
  }

  function handleContinue() {
    if (!store.petName.trim()) {
      setError("What's your pet's name?");
      return;
    }
    if (!store.petSpecies) {
      setError('Please select dog or cat.');
      return;
    }
    setError(null);
    router.push('/(onboarding)/routines');
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.surface }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityLabel="Go back"
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text variant="body" color="brand">←</Text>
        </TouchableOpacity>
        <StepBar total={3} current={1} style={{ flex: 1, marginLeft: spacing[4] }} />
      </View>

      <Text variant="display" style={{ marginBottom: spacing[2] }}>
        Who are we caring for?
      </Text>
      <Text variant="body" color="inkMuted" style={{ marginBottom: spacing[6] }}>
        You can add more pets later.
      </Text>

      {/* Photo picker */}
      <TouchableOpacity
        onPress={pickPhoto}
        style={[styles.photoPicker, { borderColor: colors.border }]}
        accessibilityLabel="Add pet photo"
      >
        {store.petPhotoUri ? (
          <Avatar name={store.petName || 'P'} photoUri={store.petPhotoUri} size={96} />
        ) : (
          <>
            <Camera size={28} color={colors.inkMuted} strokeWidth={1.75} />
            <Text variant="caption" color="inkMuted" style={{ marginTop: 6 }}>Add photo</Text>
          </>
        )}
      </TouchableOpacity>

      {error && (
        <View style={[styles.errorBox, { backgroundColor: colors.dangerSoft, borderRadius: 12 }]}>
          <Text variant="caption" color="danger">{error}</Text>
        </View>
      )}

      <Input
        label="Name"
        value={store.petName}
        onChangeText={store.setPetName}
        autoCapitalize="words"
        style={{ marginBottom: spacing[4] }}
      />

      {/* Species toggle */}
      <Text variant="caption" color="inkMuted" style={styles.fieldLabel}>Dog or cat?</Text>
      <View style={[styles.speciesRow, { marginBottom: spacing[4] }]}>
        {(['dog', 'cat'] as const).map((s) => (
          <Pressable
            key={s}
            onPress={() => handleSpecies(s)}
            style={[
              styles.speciesBtn,
              {
                borderRadius: radius.md,
                borderColor: store.petSpecies === s ? colors.brand : colors.border,
                borderWidth: store.petSpecies === s ? 1.5 : RN.hairlineWidth,
                backgroundColor: store.petSpecies === s ? colors.brandSoft : colors.surface,
              },
            ]}
            accessibilityLabel={s === 'dog' ? 'Dog' : 'Cat'}
          >
            <Text
              variant="label"
              color={store.petSpecies === s ? 'brand' : 'ink'}
            >
              {s === 'dog' ? 'Dog' : 'Cat'}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Breed + Birthday row */}
      <View style={styles.twoCol}>
        <Input
          label="Breed"
          value={store.petBreed}
          onChangeText={store.setPetBreed}
          style={{ flex: 1 }}
        />
        <View style={{ width: spacing[3] }} />
        <Input
          label="Birthday"
          value={store.petBirthMonth}
          onChangeText={store.setPetBirthMonth}
          placeholder="Mar 2022"
          style={{ flex: 1 }}
        />
      </View>
      <Text variant="caption" color="inkMuted" style={{ marginTop: spacing[2] }}>
        Not sure of the birthday? An approximate month is fine.
      </Text>

      <View style={styles.footer}>
        <Button label="Continue" variant="primary" fullWidth onPress={handleContinue} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
  },
  photoPicker: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 24,
  },
  errorBox: {
    padding: 12,
    marginBottom: 16,
  },
  fieldLabel: {
    marginBottom: 8,
  },
  speciesRow: {
    flexDirection: 'row',
    gap: 12,
  },
  speciesBtn: {
    flex: 1,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  twoCol: {
    flexDirection: 'row',
    marginTop: 16,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: 32,
  },
});
