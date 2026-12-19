// Small helpers shared by several components. The validation rules here
// mirror the backend rules so users see mistakes before submitting.

export const STATUSES = ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];

export function isValidEmail(value) {
  return /^\S+@\S+\.\S+$/.test(value);
}

// Same idea as the server's isURL check: must start with http(s):// and have a domain with a dot.
export function isValidUrl(value) {
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.includes('.');
  } catch {
    return false;
  }
}

// Dates picked in <input type="date"> are stored as midnight UTC, so we format
// them in UTC too - otherwise users west of UTC would see the previous day.
export function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

// "2026-12-25T00:00:00.000Z" -> "2026-12-25" (the format <input type="date"> expects).
export function toDateInputValue(value) {
  if (!value) return '';
  return new Date(value).toISOString().slice(0, 10);
}

// Whole days from today (the user's calendar date) until the given date. 0 = today.
export function daysUntil(value) {
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const date = new Date(value);
  const target = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return Math.round((target - today) / (24 * 60 * 60 * 1000));
}

// Human-friendly deadline text, e.g. "Due today", "Due in 3 days".
export function deadlineLabel(value) {
  const days = daysUntil(value);
  if (days < 0) return 'Deadline passed';
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `Due in ${days} days`;
}
