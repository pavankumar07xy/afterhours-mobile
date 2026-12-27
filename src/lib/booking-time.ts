/** Parse the requested appointment in India Standard Time, independent of device timezone. */
export function parseBookingTime(date: string, time: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const [year, month, day] = date.split("-").map(Number);
  if (year < 2000 || month < 1 || month > 12 || day < 1) return null;
  const calendar = new Date(Date.UTC(year, month - 1, day));
  if (calendar.getUTCFullYear() !== year || calendar.getUTCMonth() !== month - 1 || calendar.getUTCDate() !== day) return null;
  const result = new Date(`${date}T${time}:00+05:30`);
  return Number.isNaN(result.getTime()) ? null : result;
}
