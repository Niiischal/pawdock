import { z } from 'zod';
import { SPECIES, HOUSEHOLD_ROLE, CARE_KIND, CONTENT_TYPE, TASK_STATUS, PET_STATUS } from './enums';

export const ProfileSchema = z.object({
  id: z.string().uuid(),
  full_name: z.string().min(1).max(100),
  avatar_path: z.string().nullable(),
  timezone: z.string(),
  locale: z.string(),
  weight_unit: z.enum(['kg', 'lb']),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});
export type Profile = z.infer<typeof ProfileSchema>;

export const PetSchema = z.object({
  id: z.string().uuid(),
  household_id: z.string().uuid(),
  name: z.string().min(1).max(60),
  species: z.enum(SPECIES),
  breed: z.string().nullable(),
  sex: z.enum(['male', 'female', 'unknown']).nullable(),
  date_of_birth: z.string().nullable(),
  birthday_is_approximate: z.boolean(),
  adoption_date: z.string().nullable(),
  color: z.string().nullable(),
  neutered: z.boolean().nullable(),
  microchip_number: z.string().nullable(),
  weight_grams: z.number().int().positive().nullable(),
  allergies: z.array(z.string()),
  conditions: z.string().nullable(),
  diet_notes: z.string().nullable(),
  photo_path: z.string().nullable(),
  status: z.enum(PET_STATUS),
  created_by: z.string().uuid(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});
export type Pet = z.infer<typeof PetSchema>;

export const CareRoutineSchema = z.object({
  id: z.string().uuid(),
  household_id: z.string().uuid(),
  pet_id: z.string().uuid(),
  title: z.string().min(1).max(100),
  kind: z.enum(CARE_KIND),
  times: z.array(z.string()),
  days_of_week: z.array(z.number().int().min(0).max(6)).nullable(),
  usual_assignee: z.string().uuid().nullable(),
  details: z.record(z.unknown()).nullable(),
  is_active: z.boolean(),
  created_by: z.string().uuid(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});
export type CareRoutine = z.infer<typeof CareRoutineSchema>;

export const CareLogSchema = z.object({
  id: z.string().uuid(),
  household_id: z.string().uuid(),
  pet_id: z.string().uuid(),
  routine_id: z.string().uuid().nullable(),
  occurrence_date: z.string(),
  scheduled_time: z.string().nullable(),
  kind: z.enum(CARE_KIND),
  status: z.enum(TASK_STATUS),
  details: z.record(z.unknown()).nullable(),
  note: z.string().nullable(),
  photo_path: z.string().nullable(),
  logged_by: z.string().uuid(),
  logged_at: z.string().datetime(),
  created_at: z.string().datetime(),
});
export type CareLog = z.infer<typeof CareLogSchema>;
