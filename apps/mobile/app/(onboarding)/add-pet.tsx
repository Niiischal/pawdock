import { View, ScrollView, StyleSheet, TouchableOpacity, Pressable, StyleSheet as RN } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as ImagePicker from 'expo-image-picker';
import { Camera } from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { Text, Input, Button, Avatar } from '../../src/ui';
import { useOnboardingStore, defaultRoutinesForSpecies } from '../../src/features/onboarding/onboardingStore';
import { StepBar } from '../../src/features/onboarding/StepBar';
import { AddPetSchema, type AddPetForm } from '@pawdock/shared';

export default function AddPetScreen() {
  const { colors, spacing, radius } = useTheme();
  const router = useRouter();
  const store = useOnboardingStore();

  const { control, handleSubmit, setValue, watch, formState: { errors } } = useForm<AddPetForm>({
    resolver: zodResolver(AddPetSchema),
    mode: 'onBlur',
    defaultValues: {
      petName: store.petName,
      petSpecies: store.petSpecies ?? undefined,
      petBreed: store.petBreed,
      petBirthMonth: store.petBirthMonth,
    },
  });

  const petSpecies = watch('petSpecies');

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

  function onSubmit(data: AddPetForm) {
    // Sync to store before navigating
    store.setPetName(data.petName);
    store.setPetSpecies(data.petSpecies);
    if (data.petBreed) store.setPetBreed(data.petBreed);
    if (data.petBirthMonth) store.setPetBirthMonth(data.petBirthMonth);
    if (!store.routines.length) {
      store.setRoutines(defaultRoutinesForSpecies(data.petSpecies));
    }
    // push (not replace) so the user can go back from routines to fix details
    router.push('/(onboarding)/routines');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={['top', 'bottom']}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Step bar only — no back button on the first onboarding step */}
        <View style={styles.header}>
          <StepBar total={3} current={1} style={{ flex: 1 }} />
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
            <Avatar name={watch('petName') || 'P'} photoUri={store.petPhotoUri} size={96} />
          ) : (
            <>
              <Camera size={28} color={colors.inkMuted} strokeWidth={1.75} />
              <Text variant="caption" color="inkMuted" style={{ marginTop: 6 }}>Add photo</Text>
            </>
          )}
        </TouchableOpacity>

        <Controller
          control={control}
          name="petName"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Name"
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.petName?.message}
              autoCapitalize="words"
              returnKeyType="next"
              style={{ marginBottom: spacing[4] }}
            />
          )}
        />

        {/* Species toggle */}
        <Text variant="caption" color="inkMuted" style={styles.fieldLabel}>Dog or cat?</Text>
        {errors.petSpecies && (
          <Text variant="caption" color="danger" style={{ marginBottom: 6 }}>
            {errors.petSpecies.message}
          </Text>
        )}
        <Controller
          control={control}
          name="petSpecies"
          render={({ field: { onChange } }) => (
            <View style={[styles.speciesRow, { marginBottom: spacing[4] }]}>
              {(['dog', 'cat'] as const).map((s) => (
                <Pressable
                  key={s}
                  onPress={() => {
                    onChange(s);
                    store.setPetSpecies(s);
                    store.setRoutines(defaultRoutinesForSpecies(s));
                  }}
                  style={[
                    styles.speciesBtn,
                    {
                      borderRadius: radius.md,
                      borderColor: petSpecies === s ? colors.brand : (errors.petSpecies ? colors.danger : colors.border),
                      borderWidth: petSpecies === s ? 1.5 : RN.hairlineWidth,
                      backgroundColor: petSpecies === s ? colors.brandSoft : colors.surface,
                    },
                  ]}
                  accessibilityLabel={s === 'dog' ? 'Dog' : 'Cat'}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: petSpecies === s }}
                >
                  <Text variant="label" color={petSpecies === s ? 'brand' : 'ink'}>
                    {s === 'dog' ? 'Dog' : 'Cat'}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        />

        {/* Breed + Birthday */}
        <View style={styles.twoCol}>
          <Controller
            control={control}
            name="petBreed"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Breed"
                value={value ?? ''}
                onChangeText={onChange}
                onBlur={onBlur}
                style={{ flex: 1 }}
              />
            )}
          />
          <View style={{ width: spacing[3] }} />
          <Controller
            control={control}
            name="petBirthMonth"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label="Birthday"
                value={value ?? ''}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.petBirthMonth?.message}
                placeholder="Mar 2022"
                style={{ flex: 1 }}
              />
            )}
          />
        </View>
        <Text variant="caption" color="inkMuted" style={{ marginTop: spacing[2] }}>
          Not sure of the birthday? An approximate month is fine.
        </Text>

        <View style={styles.footer}>
          <Button label="Continue" variant="primary" fullWidth onPress={() => handleSubmit(onSubmit)()} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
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
  fieldLabel: {
    marginBottom: 8,
  },
  speciesRow: {
    flexDirection: 'row',
    gap: 12,
  },
  speciesBtn: {
    flex: 1,
    height: 54,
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
