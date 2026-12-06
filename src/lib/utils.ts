import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const DEFAULT_NEW_WINDOW_MONTHS = 6;
const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

function parsePublishedAt(publishedAt: string): Date | null {
  const match = DATE_ONLY_REGEX.exec(publishedAt.trim());
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);
    if (
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    ) {
      return date;
    }
    return null;
  }

  const parsed = new Date(publishedAt);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  const originalDay = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const maxDayInTargetMonth = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0
  ).getDate();
  result.setDate(Math.min(originalDay, maxDayInTargetMonth));
  return result;
}

export function isPublishedRecently(
  publishedAt: string | undefined,
  now: number,
  months = DEFAULT_NEW_WINDOW_MONTHS
): boolean {
  if (!publishedAt) return false;

  const publishedDate = parsePublishedAt(publishedAt);
  if (!publishedDate) return false;

  const expiresAt = addMonths(publishedDate, months);
  return now >= publishedDate.getTime() && now < expiresAt.getTime();
}
