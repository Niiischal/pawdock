import { parseBirthMonth, petAge } from '../features/onboarding/dateUtils';

describe('parseBirthMonth', () => {
  it('parses "Mar 2022"', () => {
    expect(parseBirthMonth('Mar 2022')).toBe('2022-03-01');
  });
  it('parses lowercase "mar 2022"', () => {
    expect(parseBirthMonth('mar 2022')).toBe('2022-03-01');
  });
  it('parses "December 2020"', () => {
    expect(parseBirthMonth('December 2020')).toBe('2020-12-01');
  });
  it('parses "2022-03"', () => {
    expect(parseBirthMonth('2022-03')).toBe('2022-03-01');
  });
  it('returns null for empty string', () => {
    expect(parseBirthMonth('')).toBeNull();
  });
  it('returns null for garbage input', () => {
    expect(parseBirthMonth('not a date')).toBeNull();
  });
  it('returns null for year-only', () => {
    expect(parseBirthMonth('2022')).toBeNull();
  });
});

describe('petAge', () => {
  it('returns empty string for null', () => {
    expect(petAge(null)).toBe('');
  });
  it('returns newborn for birth today', () => {
    const today = new Date().toISOString().slice(0, 10);
    expect(petAge(today)).toBe('newborn');
  });
  it('returns months for < 12 months old', () => {
    const dob = new Date();
    dob.setMonth(dob.getMonth() - 5);
    expect(petAge(dob.toISOString().slice(0, 10))).toBe('5 mo');
  });
  it('returns years for >= 12 months', () => {
    const dob = new Date();
    dob.setFullYear(dob.getFullYear() - 2);
    expect(petAge(dob.toISOString().slice(0, 10))).toBe('2 yrs');
  });
  it('uses singular for 1 yr', () => {
    const dob = new Date();
    dob.setFullYear(dob.getFullYear() - 1);
    expect(petAge(dob.toISOString().slice(0, 10))).toBe('1 yr');
  });
});
