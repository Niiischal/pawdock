// Shared enums — keep content_type lists identical between app and server (fix #8 from implementation notes)
export const SPECIES = ['dog', 'cat'] as const;
export type Species = typeof SPECIES[number];

export const HOUSEHOLD_ROLE = ['owner', 'admin', 'member'] as const;
export type HouseholdRole = typeof HOUSEHOLD_ROLE[number];

export const CARE_KIND = ['feeding', 'walk', 'medication', 'litter', 'grooming', 'play', 'other'] as const;
export type CareKind = typeof CARE_KIND[number];

export const CONTENT_TYPE = ['url', 'text', 'image', 'video', 'pdf', 'document', 'audio'] as const;
export type ContentType = typeof CONTENT_TYPE[number];

export const TASK_STATUS = ['done', 'skipped'] as const;
export type TaskStatus = typeof TASK_STATUS[number];

export const PET_STATUS = ['active', 'memorial', 'archived'] as const;
export type PetStatus = typeof PET_STATUS[number];
