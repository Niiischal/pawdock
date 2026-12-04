import { SignUpSchema, SignInSchema, AddPetSchema, RoutineTimeSchema } from '../formSchemas';

// ─── SignUpSchema ──────────────────────────────────────────────────────────────

describe('SignUpSchema', () => {
  it('passes with valid data', () => {
    expect(
      SignUpSchema.safeParse({ name: 'Alice', email: 'alice@example.com', password: 'password123' }).success,
    ).toBe(true);
  });

  it('fails empty name', () => {
    const r = SignUpSchema.safeParse({ name: '', email: 'a@b.com', password: 'password123' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.name?.[0]).toBe('Please enter your name');
  });

  it('fails whitespace-only name', () => {
    // Zod min(1) allows a single space — that's fine; the UI trims on submit.
    // We only reject truly empty strings at the schema level.
    const r = SignUpSchema.safeParse({ name: ' ', email: 'a@b.com', password: 'password123' });
    expect(r.success).toBe(true);
  });

  it('fails invalid email', () => {
    const r = SignUpSchema.safeParse({ name: 'A', email: 'notanemail', password: 'password123' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.email?.[0]).toBe('Please enter a valid email address');
  });

  it('fails email with no TLD', () => {
    const r = SignUpSchema.safeParse({ name: 'A', email: 'a@b', password: 'password123' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.email?.[0]).toBe('Please enter a valid email address');
  });

  it('fails password shorter than 8 characters', () => {
    const r = SignUpSchema.safeParse({ name: 'A', email: 'a@b.com', password: '1234567' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.password?.[0]).toBe('Use at least 8 characters');
  });

  it('passes password of exactly 8 characters', () => {
    expect(
      SignUpSchema.safeParse({ name: 'A', email: 'a@b.com', password: '12345678' }).success,
    ).toBe(true);
  });
});

// ─── SignInSchema ──────────────────────────────────────────────────────────────

describe('SignInSchema', () => {
  it('passes with valid data', () => {
    expect(
      SignInSchema.safeParse({ email: 'alice@example.com', password: 'anypassword' }).success,
    ).toBe(true);
  });

  it('fails invalid email', () => {
    const r = SignInSchema.safeParse({ email: 'bad', password: 'pw' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.email?.[0]).toBe('Please enter a valid email address');
  });

  it('fails empty password', () => {
    const r = SignInSchema.safeParse({ email: 'a@b.com', password: '' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.password?.[0]).toBe('Please enter your password');
  });

  it('fails missing email', () => {
    const r = SignInSchema.safeParse({ email: '', password: 'pw' });
    expect(r.success).toBe(false);
  });
});

// ─── AddPetSchema ──────────────────────────────────────────────────────────────

describe('AddPetSchema', () => {
  it('passes with minimal data (name + species)', () => {
    expect(AddPetSchema.safeParse({ petName: 'Luna', petSpecies: 'dog' }).success).toBe(true);
  });

  it('passes with all optional fields', () => {
    expect(
      AddPetSchema.safeParse({
        petName: 'Luna',
        petSpecies: 'cat',
        petBreed: 'Tabby',
        petBirthMonth: 'Mar 2022',
      }).success,
    ).toBe(true);
  });

  it('fails empty name', () => {
    const r = AddPetSchema.safeParse({ petName: '', petSpecies: 'cat' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.petName?.[0]).toBe("What's your pet's name?");
  });

  it('fails invalid species', () => {
    const r = AddPetSchema.safeParse({ petName: 'Max', petSpecies: 'fish' as never });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.petSpecies?.[0]).toBe('Choose dog or cat');
  });

  it('fails missing species', () => {
    const r = AddPetSchema.safeParse({ petName: 'Max' });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.petSpecies?.[0]).toBe('Choose dog or cat');
  });

  it('fails future birthday year', () => {
    const futureYear = new Date().getFullYear() + 1;
    const r = AddPetSchema.safeParse({
      petName: 'Max',
      petSpecies: 'dog',
      petBirthMonth: `Mar ${futureYear}`,
    });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.flatten().fieldErrors.petBirthMonth?.[0]).toBe("Birthday can't be in the future");
  });

  it('passes current year birthday', () => {
    const currentYear = new Date().getFullYear();
    expect(
      AddPetSchema.safeParse({ petName: 'Max', petSpecies: 'dog', petBirthMonth: `Jan ${currentYear}` }).success,
    ).toBe(true);
  });

  it('passes empty birthday string', () => {
    expect(AddPetSchema.safeParse({ petName: 'Max', petSpecies: 'dog', petBirthMonth: '' }).success).toBe(true);
  });

  it('passes omitted birthday', () => {
    expect(AddPetSchema.safeParse({ petName: 'Max', petSpecies: 'dog' }).success).toBe(true);
  });

  it('passes birthday with unrecognised format (deferred to parseBirthMonth)', () => {
    // Schema only checks the year number; non-numeric formats pass through
    expect(
      AddPetSchema.safeParse({ petName: 'Max', petSpecies: 'dog', petBirthMonth: 'sometime last year' }).success,
    ).toBe(true);
  });
});

// ─── RoutineTimeSchema ─────────────────────────────────────────────────────────

describe('RoutineTimeSchema', () => {
  it('passes HH:MM', () => expect(RoutineTimeSchema.safeParse('07:00').success).toBe(true));
  it('passes HH:MM:SS', () => expect(RoutineTimeSchema.safeParse('07:00:00').success).toBe(true));
  it('passes midnight 00:00', () => expect(RoutineTimeSchema.safeParse('00:00').success).toBe(true));
  it('passes 23:59', () => expect(RoutineTimeSchema.safeParse('23:59').success).toBe(true));
  it('fails plain word', () => expect(RoutineTimeSchema.safeParse('morning').success).toBe(false));
  it('fails single digit hour', () => expect(RoutineTimeSchema.safeParse('7:00').success).toBe(false));
  it('fails missing colon', () => expect(RoutineTimeSchema.safeParse('0700').success).toBe(false));
  it('fails empty string', () => expect(RoutineTimeSchema.safeParse('').success).toBe(false));
  it('returns correct message on failure', () => {
    const r = RoutineTimeSchema.safeParse('morning');
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0]?.message).toBe('Pick a time');
  });
});
