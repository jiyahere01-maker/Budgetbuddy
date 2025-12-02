import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { formatAmount, formatDate, emotionToEmoji } from './formatters';

describe('Formatter Utility Functions', () => {
  describe('Property-Based Tests', () => {
    it('Property 31: Utility function safety - formatAmount never throws on any input', () => {
      // Feature: transaction-history-module, Property 31: Utility function safety
      // Validates: Requirements 12.4
      fc.assert(
        fc.property(fc.anything(), (input: any) => {
          let result: string;
          expect(() => {
            result = formatAmount(input);
          }).not.toThrow();
          // Should always return a string
          expect(typeof result!).toBe('string');
        }),
        { numRuns: 100 }
      );
    });

    it('Property 31: Utility function safety - formatDate never throws on any input', () => {
      // Feature: transaction-history-module, Property 31: Utility function safety
      // Validates: Requirements 12.4
      fc.assert(
        fc.property(fc.anything(), (input: any) => {
          let result: string;
          expect(() => {
            result = formatDate(input);
          }).not.toThrow();
          // Should always return a string
          expect(typeof result!).toBe('string');
        }),
        { numRuns: 100 }
      );
    });

    it('Property 31: Utility function safety - emotionToEmoji never throws on any input', () => {
      // Feature: transaction-history-module, Property 31: Utility function safety
      // Validates: Requirements 12.4
      fc.assert(
        fc.property(fc.anything(), (input: any) => {
          let result: string;
          expect(() => {
            result = emotionToEmoji(input);
          }).not.toThrow();
          // Should always return a string (emoji)
          expect(typeof result!).toBe('string');
          expect(result!.length).toBeGreaterThan(0);
        }),
        { numRuns: 100 }
      );
    });
  });

  describe('Unit Tests - formatAmount', () => {
    it('formats positive numbers correctly', () => {
      expect(formatAmount(100)).toBe('$100.00');
      expect(formatAmount(1234.56)).toBe('$1,234.56');
      expect(formatAmount(0.99)).toBe('$0.99');
    });

    it('formats negative numbers correctly', () => {
      expect(formatAmount(-50)).toBe('-$50.00');
      expect(formatAmount(-1234.56)).toBe('-$1,234.56');
    });

    it('formats zero correctly', () => {
      expect(formatAmount(0)).toBe('$0.00');
    });

    it('formats large numbers correctly', () => {
      expect(formatAmount(1000000)).toBe('$1,000,000.00');
      expect(formatAmount(999999.99)).toBe('$999,999.99');
    });

    it('handles locale-aware formatting', () => {
      // US locale uses comma as thousands separator
      expect(formatAmount(1234.56, 'en-US')).toBe('$1,234.56');
      
      // Test with invalid locale - Intl.NumberFormat handles it gracefully
      const result = formatAmount(1234.56, 'invalid-locale');
      // Should still produce a valid currency string
      expect(result).toMatch(/\$.*1.*234.*56/);
    });

    it('returns safe default for invalid inputs', () => {
      expect(formatAmount(NaN)).toBe('$0.00');
      expect(formatAmount(Infinity)).toBe('$0.00');
      expect(formatAmount(-Infinity)).toBe('$0.00');
      expect(formatAmount(null as any)).toBe('$0.00');
      expect(formatAmount(undefined as any)).toBe('$0.00');
      expect(formatAmount('not a number' as any)).toBe('$0.00');
    });
  });

  describe('Unit Tests - formatDate', () => {
    it('formats ISO strings correctly in short format', () => {
      const result = formatDate('2024-01-15T10:30:00Z', 'short');
      expect(result).toMatch(/01\/15\/2024/);
    });

    it('formats ISO strings correctly in long format', () => {
      const result = formatDate('2024-01-15T10:30:00Z', 'long');
      expect(result).toMatch(/January 15, 2024/);
    });

    it('formats Date objects correctly', () => {
      const date = new Date('2024-01-15T10:30:00Z');
      const result = formatDate(date, 'short');
      expect(result).toMatch(/01\/15\/2024/);
    });

    it('handles invalid dates', () => {
      expect(formatDate('invalid-date')).toBe('Invalid date');
      expect(formatDate('not a date')).toBe('Invalid date');
      expect(formatDate(null as any)).toBe('Invalid date');
      expect(formatDate(undefined as any)).toBe('Invalid date');
      expect(formatDate('' as any)).toBe('Invalid date');
    });

    it('uses short format by default', () => {
      const result = formatDate('2024-01-15T10:30:00Z');
      expect(result).toMatch(/01\/15\/2024/);
    });

    it('formats both short and long formats consistently', () => {
      const dateStr = '2024-12-25T00:00:00Z';
      const shortResult = formatDate(dateStr, 'short');
      const longResult = formatDate(dateStr, 'long');
      
      expect(shortResult).toMatch(/12\/25\/2024/);
      expect(longResult).toMatch(/December 25, 2024/);
    });
  });

  describe('Unit Tests - emotionToEmoji', () => {
    it('maps known moods to correct emojis', () => {
      expect(emotionToEmoji('happy')).toBe('😊');
      expect(emotionToEmoji('sad')).toBe('😢');
      expect(emotionToEmoji('stress')).toBe('😰');
      expect(emotionToEmoji('anxious')).toBe('😟');
      expect(emotionToEmoji('excited')).toBe('🤩');
      expect(emotionToEmoji('bored')).toBe('😑');
      expect(emotionToEmoji('motivated')).toBe('💪');
      expect(emotionToEmoji('impulsive')).toBe('🤔');
      expect(emotionToEmoji('neutral')).toBe('😐');
      expect(emotionToEmoji('loneliness')).toBe('😔');
    });

    it('handles unknown moods with neutral emoji', () => {
      expect(emotionToEmoji('unknown')).toBe('😐');
      expect(emotionToEmoji('random-mood')).toBe('😐');
      expect(emotionToEmoji('xyz')).toBe('😐');
    });

    it('handles null and undefined with neutral emoji', () => {
      expect(emotionToEmoji(null)).toBe('😐');
      expect(emotionToEmoji(undefined)).toBe('😐');
    });

    it('handles case variations', () => {
      expect(emotionToEmoji('HAPPY')).toBe('😊');
      expect(emotionToEmoji('Happy')).toBe('😊');
      expect(emotionToEmoji('HaPpY')).toBe('😊');
    });

    it('handles whitespace in mood strings', () => {
      expect(emotionToEmoji('  happy  ')).toBe('😊');
      expect(emotionToEmoji(' sad ')).toBe('😢');
    });
  });
});
