import { endOfDay, format, parseISO } from "date-fns";

export function formatDate(date: string | Date, pattern = "MMM d, yyyy"): string {
  return format(new Date(date), pattern);
}

// Bare "yyyy-MM-dd" without the UTC→local shift `new Date("yyyy-MM-dd")` causes.
export function formatISODate(isoDate: string, pattern = "MMM d, yyyy"): string {
  return format(parseISO(isoDate), pattern);
}

export function toISODateString(date: Date = new Date()): string {
  return format(date, "yyyy-MM-dd");
}

export function endOfToday(): Date {
  return endOfDay(new Date());
}
