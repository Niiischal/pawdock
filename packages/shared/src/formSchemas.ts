import { z } from 'zod';
import { SPECIES } from './enums';

export const SignUpSchema = z.object({
  name: z.string().min(1, 'Please enter your name'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Use at least 8 characters'),
});
export type SignUpForm = z.infer<typeof SignUpSchema>;

export const SignInSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Please enter your password'),
});
export type SignInForm = z.infer<typeof SignInSchema>;

export const AddPetSchema = z.object({
  petName: z.string().min(1, "What's your pet's name?"),
  petSpecies: z.enum(SPECIES, { errorMap: () => ({ message: 'Choose dog or cat' }) }),
  petBreed: z.string().optional(),
  petBirthMonth: z.string()
    .optional()
    .refine((val) => {
      if (!val || val.trim() === '') return true;
      // "Mar 2022" or "2022" or "March 2022" — just must not be in the future
      const parts = val.trim().split(/\s+/);
      const year = parseInt(parts[parts.length - 1], 10);
      if (isNaN(year)) return true; // let parseBirthMonth handle format errors
      return year <= new Date().getFullYear();
    }, "Birthday can't be in the future"),
});
export type AddPetForm = z.infer<typeof AddPetSchema>;

// Routines: just validates that at least one is enabled — no form fields to validate
// but we can validate the time format for each routine
export const RoutineTimeSchema = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Pick a time');
