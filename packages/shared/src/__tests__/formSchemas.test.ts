import { SignUpSchema, SignInSchema, AddPetSchema, RoutineTimeSchema } from '../formSchemas';

describe('SignUpSchema', () => {
  it('passes with valid data', () => {
    expect(SignUpSchema.safeParse({ name: 'Alice', email: 'alice@example.com', password: 'password123' }).success).toBe(true);
  });
  it('fails empty name', () => {
    const r = SignUpSchema.safeParse({ name: '', email: 'a@b.com', password: 'password123' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.name?.[0]).toBe('Please enter your name');
  });
  it('fails invalid email', () => {
    const r = SignUpSchema.safeParse({ name: 'A', email: 'notanemail', password: 'password123' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.email?.[0]).toBe('Please enter a valid email address');
  });
  it('fails short password', () => {
    const r = SignUpSchema.safeParse({ name: 'A', email: 'a@b.com', password: '1234567' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.password?.[0]).toBe('Use at least 8 characters');
  });
});

describe('SignInSchema', () => {
  it('passes with valid data', () => {
    expect(SignInSchema.safeParse({ email: 'alice@example.com', password: 'anypassword' }).success).toBe(true);
  });
  it('fails invalid email', () => {
    const r = SignInSchema.safeParse({ email: 'bad', password: 'pw' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.email?.[0]).toBe('Please enter a valid email address');
  });
});

describe('AddPetSchema', () => {
  it('passes with minimal data', () => {
    expect(AddPetSchema.safeParse({ petName: 'Luna', petSpecies: 'dog' }).success).toBe(true);
  });
  it('fails empty name', () => {
    const r = AddPetSchema.safeParse({ petName: '', petSpecies: 'cat' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.petName?.[0]).toBe("What's your pet's name?");
  });
  it('fails invalid species', () => {
    const r = AddPetSchema.safeParse({ petName: 'Max', petSpecies: 'fish' as any });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.petSpecies?.[0]).toBe('Choose dog or cat');
  });
  it('fails future birthday year', () => {
    const futureYear = new Date().getFullYear() + 1;
    const r = AddPetSchema.safeParse({ petName: 'Max', petSpecies: 'dog', petBirthMonth: `Mar ${futureYear}` });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.petBirthMonth?.[0]).toBe("Birthday can't be in the future");
  });
  it('passes empty birthday', () => {
    expect(AddPetSchema.safeParse({ petName: 'Max', petSpecies: 'dog', petBirthMonth: '' }).success).toBe(true);
  });
  it('passes valid birthday', () => {
    expect(AddPetSchema.safeParse({ petName: 'Max', petSpecies: 'dog', petBirthMonth: 'Mar 2022' }).success).toBe(true);
  });
});

describe('RoutineTimeSchema', () => {
  it('passes HH:MM', () => expect(RoutineTimeSchema.safeParse('07:00').success).toBe(true));
  it('passes HH:MM:SS', () => expect(RoutineTimeSchema.safeParse('07:00:00').success).toBe(true));
  it('fails non-time', () => expect(RoutineTimeSchema.safeParse('morning').success).toBe(false));
});
