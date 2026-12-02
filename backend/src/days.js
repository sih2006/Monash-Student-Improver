// Dates as "YYYY-MM-DD" strings, in Malaysia time.

export function todayIn(timeZone = 'Asia/Kuala_Lumpur', now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

const toUtc = (day) => new Date(day + 'T00:00:00Z');
const toDay = (date) => date.toISOString().slice(0, 10);

export const isDay = (text) => typeof text === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(toUtc(text).getTime()) && toDay(toUtc(text)) === text;
