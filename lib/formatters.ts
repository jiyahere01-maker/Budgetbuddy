/**
 * Utility functions for formatting transaction data
 */

/**
 * Format currency amounts consistently with locale support
 * @param amount - The numeric amount to format
 * @param locale - The locale to use for formatting (default: 'en-US')
 * @returns Formatted currency string with $ symbol and 2 decimal places
 */
export function formatAmount(amount: number, locale: string = 'en-US'): string {
  // Handle invalid inputs with safe default
  if (typeof amount !== 'number' || isNaN(amount) || !isFinite(amount)) {
    return '$0.00';
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch (error) {
    // Fallback if locale is invalid
    return `$${amount.toFixed(2)}`;
  }
}

/**
 * Format dates consistently in human-readable format
 * @param date - ISO string or Date object to format
 * @param format - 'short' (MM/DD/YYYY) or 'long' (Month DD, YYYY)
 * @returns Formatted date string or 'Invalid date' for unparseable input
 */
export function formatDate(
  date: string | Date,
  format: 'short' | 'long' = 'short'
): string {
  // Handle invalid inputs
  if (!date) {
    return 'Invalid date';
  }

  const d = typeof date === 'string' ? new Date(date) : date;
  
  // Check if date is valid
  if (!(d instanceof Date) || isNaN(d.getTime())) {
    return 'Invalid date';
  }

  try {
    if (format === 'long') {
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    }
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch (error) {
    return 'Invalid date';
  }
}

/**
 * Convert mood labels to emoji representations
 * @param mood - Mood label string (or null/undefined)
 * @returns Emoji string representing the mood
 */
export function emotionToEmoji(mood: string | null | undefined): string {
  // Handle null/undefined/non-string with neutral default
  if (!mood || typeof mood !== 'string') {
    return '😐';
  }

  const emojiMap: Record<string, string> = {
    happy: '😊',
    sad: '😢',
    stress: '😰',
    anxious: '😟',
    excited: '🤩',
    bored: '😑',
    motivated: '💪',
    impulsive: '🤔',
    neutral: '😐',
    loneliness: '😔',
  };

  // Convert to lowercase for case-insensitive matching
  const normalizedMood = mood.toLowerCase().trim();
  
  // Return mapped emoji or neutral default for unknown moods
  return emojiMap[normalizedMood] || '😐';
}
