const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Calculates subscription expiry timestamp by adding durationDays to startDate.
 */
export const calculateExpiryDate = (startDate, durationDays) => {
  return new Date(startDate.getTime() + durationDays * MS_PER_DAY);
};

/**
 * Converts a Date to start-of-day UTC timestamp corresponding to its Asia/Kolkata calendar date.
 * Ensures consistent day counting regardless of server timezone (Render UTC vs local IST).
 */
const toISTDateTimestamp = (date) => {
  const istDateStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
  return Date.parse(`${istDateStr}T00:00:00.000Z`);
};

/**
 * Returns whole calendar days remaining until expiryDate in Asia/Kolkata timezone.
 */
export const getRemainingDays = (expiryDate, now = new Date()) => {
  const expiryDay = toISTDateTimestamp(new Date(expiryDate));
  const currentDay = toISTDateTimestamp(new Date(now));
  return Math.round((expiryDay - currentDay) / MS_PER_DAY);
};

export const formatReadableDate = (date) => {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date));
};
