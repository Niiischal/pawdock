const MONTHS: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
};

/** Parse "Mar 2022" or "2022-03" to "YYYY-MM-DD". Returns null if unrecognised. */
export function parseBirthMonth(input: string): string | null {
  const parts = input.trim().split(/\s+/);
  if (parts.length === 2) {
    const mon = MONTHS[parts[0].toLowerCase().slice(0, 3)];
    const yr = parts[1];
    if (mon && /^\d{4}$/.test(yr)) return `${yr}-${mon}-01`;
  }
  if (/^\d{4}-\d{2}$/.test(input.trim())) return `${input.trim()}-01`;
  return null;
}

/** Human-readable age from ISO date string. */
export function petAge(dateOfBirth: string | null): string {
  if (!dateOfBirth) return '';
  const dob = new Date(dateOfBirth);
  const now = new Date();
  const months =
    (now.getFullYear() - dob.getFullYear()) * 12 +
    (now.getMonth() - dob.getMonth());
  if (months < 1) return 'newborn';
  if (months < 12) return `${months} mo`;
  const years = Math.floor(months / 12);
  return `${years} yr${years === 1 ? '' : 's'}`;
}
