import { create } from 'zustand';

export type RoutinePreset = {
  id: string;
  title: string;
  kind: 'feeding' | 'walk' | 'medication' | 'litter' | 'grooming' | 'play' | 'other';
  time: string; // "HH:MM:SS"
  enabled: boolean;
};

export type OnboardingState = {
  petName: string;
  petSpecies: 'dog' | 'cat' | null;
  petBreed: string;
  petBirthMonth: string; // "YYYY-MM" or empty
  petBirthdayIsApproximate: boolean;
  petPhotoUri: string | null;
  routines: RoutinePreset[];

  setPetName: (v: string) => void;
  setPetSpecies: (v: 'dog' | 'cat') => void;
  setPetBreed: (v: string) => void;
  setPetBirthMonth: (v: string) => void;
  setPetBirthdayIsApproximate: (v: boolean) => void;
  setPetPhotoUri: (v: string | null) => void;
  setRoutines: (v: RoutinePreset[]) => void;
  toggleRoutine: (id: string) => void;
  setRoutineTime: (id: string, time: string) => void;
  reset: () => void;
};

const DOG_PRESETS: RoutinePreset[] = [
  { id: 'breakfast', title: 'Breakfast', kind: 'feeding', time: '08:00:00', enabled: true },
  { id: 'dinner', title: 'Dinner', kind: 'feeding', time: '18:00:00', enabled: true },
  { id: 'morning-walk', title: 'Morning walk', kind: 'walk', time: '07:00:00', enabled: true },
  { id: 'evening-walk', title: 'Evening walk', kind: 'walk', time: '19:00:00', enabled: false },
];

const CAT_PRESETS: RoutinePreset[] = [
  { id: 'breakfast', title: 'Breakfast', kind: 'feeding', time: '08:00:00', enabled: true },
  { id: 'dinner', title: 'Dinner', kind: 'feeding', time: '18:00:00', enabled: true },
  { id: 'litter', title: 'Litter box', kind: 'litter', time: '09:00:00', enabled: true },
];

export function defaultRoutinesForSpecies(species: 'dog' | 'cat'): RoutinePreset[] {
  return species === 'dog' ? DOG_PRESETS.map(r => ({ ...r })) : CAT_PRESETS.map(r => ({ ...r }));
}

const initial = {
  petName: '',
  petSpecies: null as 'dog' | 'cat' | null,
  petBreed: '',
  petBirthMonth: '',
  petBirthdayIsApproximate: false,
  petPhotoUri: null as string | null,
  routines: [] as RoutinePreset[],
};

export const useOnboardingStore = create<OnboardingState>((set) => ({
  ...initial,
  setPetName: (v) => set({ petName: v }),
  setPetSpecies: (v) =>
    set((s) => ({
      petSpecies: v,
      routines: s.routines.length === 0 ? defaultRoutinesForSpecies(v) : s.routines,
    })),
  setPetBreed: (v) => set({ petBreed: v }),
  setPetBirthMonth: (v) => set({ petBirthMonth: v }),
  setPetBirthdayIsApproximate: (v) => set({ petBirthdayIsApproximate: v }),
  setPetPhotoUri: (v) => set({ petPhotoUri: v }),
  setRoutines: (v) => set({ routines: v }),
  toggleRoutine: (id) =>
    set((s) => ({
      routines: s.routines.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)),
    })),
  setRoutineTime: (id, time) =>
    set((s) => ({
      routines: s.routines.map((r) => (r.id === id ? { ...r, time } : r)),
    })),
  reset: () => set(initial),
}));
