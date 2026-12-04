/**
 * Format an "HH:MM" or "HH:MM:SS" string for display, following the device's
 * 12/24-hour preference via Intl/toLocaleTimeString.
 *
 * Returns "" for null/undefined input so callers can safely interpolate.
 */
export function formatHMS(hms: string | null | undefined): string {
  if (!hms) return '';
  const [h = 0, m = 0] = hms.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/**
 * Given an IANA timezone string (e.g. "Asia/Kathmandu"), return today's date
 * in that timezone as a "YYYY-MM-DD" string.
 *
 * Falls back to the device's local date if the timezone is invalid.
 */
export function localDateInTz(timezone: string): string {
  try {
    // Intl.DateTimeFormat with timeZone gives us the wall-clock date in that tz
    const parts = new Intl.DateTimeFormat('en-CA', { // en-CA gives YYYY-MM-DD natively
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value;
    const mo = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && mo && d) return `${y}-${mo}-${d}`;
  } catch {
    // fall through
  }
  // Fallback: device local date
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/**
 * Return the current wall-clock time (hours + minutes) in a given IANA timezone.
 * Used by taskStatus to compare scheduled times correctly.
 */
export function nowInTz(timezone: string): { hours: number; minutes: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    }).formatToParts(new Date());
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
    return { hours: h, minutes: m };
  } catch {
    const d = new Date();
    return { hours: d.getHours(), minutes: d.getMinutes() };
  }
}
