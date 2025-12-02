/**
 * Property-based tests for TransactionTable component
 * Using fast-check for property-based testing
 */

import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import * as fc from 'fast-check'
import TransactionTable from './TransactionTable'
import { Transaction } from '@/types'

// Generators for property-based testing
const transactionGenerator = fc.record({
  id: fc.uuid(),
  user_id: fc.uuid(),
  amount: fc.double({ min: -10000, max: 10000, noNaN: true }),
  category: fc.oneof(
    fc.constant('groceries'),
    fc.constant('dining'),
    fc.constant('entertainment'),
    fc.constant('transportation'),
    fc.constant('utilities'),
    fc.constant('shopping'),
    fc.constant(undefined)
  ),
  note: fc.oneof(fc.string({ minLength: 0, maxLength: 200 }), fc.constant(undefined)),
  mood: fc.oneof(
    fc.constant('happy'),
    fc.constant('sad'),
    fc.constant('stress'),
    fc.constant('anxious'),
    fc.constant('excited'),
    fc.constant('neutral'),
    fc.constant(undefined),
    fc.constant(null)
  ),
  created_at: fc.date({ min: new Date('2020-01-01'), max: new Date() }).map(d => d.toISOString()),
  deleted_at: fc.constant(null),
}) as fc.Arbitrary<Transaction>

describe('TransactionTable Property-Based Tests', () => {
  // Feature: transaction-history-module, Property 4: Table structure completeness
  // **Validates: Requirements 2.3**
  it('Property 4: should render all required columns for any transaction list', () => {
    fc.assert(
      fc.property(
        fc.array(transactionGenerator, { minLength: 1, maxLength: 10 }),
        (transactions) => {
          const mockEdit = () => {}
          const mockDelete = () => {}

          const { container } = render(
            <TransactionTable
              transactions={transactions}
              onEdit={mockEdit}
              onDelete={mockDelete}
            />
          )

          // Check desktop table has all required column headers
          const tableHeaders = container.querySelectorAll('thead th')
          const headerTexts = Array.from(tableHeaders).map(th => th.textContent?.toLowerCase())

          // All required columns should be present
          expect(headerTexts.some(text => text?.includes('date'))).toBe(true)
          expect(headerTexts.some(text => text?.includes('category'))).toBe(true)
          expect(headerTexts.some(text => text?.includes('amount'))).toBe(true)
          expect(headerTexts.some(text => text?.includes('mood'))).toBe(true)
          expect(headerTexts.some(text => text?.includes('note'))).toBe(true)
          expect(headerTexts.some(text => text?.includes('actions'))).toBe(true)

          // Check that each transaction row has edit and delete buttons
          const editButtons = container.querySelectorAll('[aria-label*="Edit transaction"]')
          const deleteButtons = container.querySelectorAll('[aria-label*="Delete transaction"]')

          expect(editButtons.length).toBeGreaterThanOrEqual(transactions.length)
          expect(deleteButtons.length).toBeGreaterThanOrEqual(transactions.length)
        }
      ),
      { numRuns: 100 }
    )
  })

  // Feature: transaction-history-module, Property 21: Mood to emoji mapping
  // **Validates: Requirements 8.1**
  it('Property 21: should display correct emoji for any mood label', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('happy', 'sad', 'stress', 'anxious', 'excited', 'bored', 'motivated', 'impulsive', 'neutral', 'loneliness'),
        (mood) => {
          const transaction: Transaction = {
            id: '123',
            amount: 100,
            category: 'test',
            mood: mood,
            created_at: new Date().toISOString(),
          }

          const mockEdit = () => {}
          const mockDelete = () => {}

          const { container } = render(
            <TransactionTable
              transactions={[transaction]}
              onEdit={mockEdit}
              onDelete={mockDelete}
            />
          )

          // Expected emoji mappings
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
          }

          const expectedEmoji = emojiMap[mood]
          const moodElements = container.querySelectorAll(`[title="${mood}"]`)
          
          // At least one element should contain the expected emoji
          let foundEmoji = false
          moodElements.forEach(el => {
            if (el.textContent?.includes(expectedEmoji)) {
              foundEmoji = true
            }
          })

          expect(foundEmoji).toBe(true)
        }
      ),
      { numRuns: 100 }
    )
  })

  // Feature: transaction-history-module, Property 22: Emoji mapping consistency
  // **Validates: Requirements 8.3**
  it('Property 22: should return same emoji for same mood across multiple renders', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constantFrom('happy', 'sad', 'stress', 'anxious', 'excited'),
          fc.constant(null),
          fc.constant(undefined)
        ),
        (mood) => {
          const transaction: Transaction = {
            id: '123',
            amount: 100,
            category: 'test',
            mood: mood as string | undefined,
            created_at: new Date().toISOString(),
          }

          const mockEdit = () => {}
          const mockDelete = () => {}

          // Render multiple times
          const { container: container1 } = render(
            <TransactionTable
              transactions={[transaction]}
              onEdit={mockEdit}
              onDelete={mockDelete}
            />
          )

          const { container: container2 } = render(
            <TransactionTable
              transactions={[transaction]}
              onEdit={mockEdit}
              onDelete={mockDelete}
            />
          )

          // Get emoji from both renders
          const emoji1 = container1.querySelector('[title]')?.textContent?.trim()
          const emoji2 = container2.querySelector('[title]')?.textContent?.trim()

          // Should be the same
          expect(emoji1).toBe(emoji2)
        }
      ),
      { numRuns: 100 }
    )
  })

  // Feature: transaction-history-module, Property 23: Amount formatting
  // **Validates: Requirements 9.1**
  it('Property 23: should format any amount with currency symbol and two decimal places', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -10000, max: 10000, noNaN: true }),
        (amount) => {
          const transaction: Transaction = {
            id: '123',
            amount: amount,
            category: 'test',
            created_at: new Date().toISOString(),
          }

          const mockEdit = () => {}
          const mockDelete = () => {}

          const { container } = render(
            <TransactionTable
              transactions={[transaction]}
              onEdit={mockEdit}
              onDelete={mockDelete}
            />
          )

          // Find the amount display
          const amountText = container.textContent || ''

          // Should contain $ symbol
          expect(amountText).toContain('$')

          // Should have exactly 2 decimal places (check for pattern like $X.XX)
          const amountMatch = amountText.match(/\$[\d,]+\.\d{2}/)
          expect(amountMatch).not.toBeNull()
        }
      ),
      { numRuns: 100 }
    )
  })

  // Feature: transaction-history-module, Property 24: Date formatting
  // **Validates: Requirements 9.2**
  it('Property 24: should format any date in consistent human-readable format', () => {
    fc.assert(
      fc.property(
        fc.date({ min: new Date('2020-01-01'), max: new Date() }),
        (date) => {
          const transaction: Transaction = {
            id: '123',
            amount: 100,
            category: 'test',
            created_at: date.toISOString(),
          }

          const mockEdit = () => {}
          const mockDelete = () => {}

          const { container } = render(
            <TransactionTable
              transactions={[transaction]}
              onEdit={mockEdit}
              onDelete={mockDelete}
            />
          )

          const dateText = container.textContent || ''

          // Should match MM/DD/YYYY format (short format)
          const dateMatch = dateText.match(/\d{2}\/\d{2}\/\d{4}/)
          expect(dateMatch).not.toBeNull()
        }
      ),
      { numRuns: 100 }
    )
  })

  // Feature: transaction-history-module, Property 26: Date formatting consistency
  // **Validates: Requirements 9.4**
  it('Property 26: should format same date consistently across multiple renders', () => {
    fc.assert(
      fc.property(
        fc.date({ min: new Date('2020-01-01'), max: new Date() }),
        (date) => {
          const transaction: Transaction = {
            id: '123',
            amount: 100,
            category: 'test',
            created_at: date.toISOString(),
          }

          const mockEdit = () => {}
          const mockDelete = () => {}

          // Render multiple times
          const { container: container1 } = render(
            <TransactionTable
              transactions={[transaction]}
              onEdit={mockEdit}
              onDelete={mockDelete}
            />
          )

          const { container: container2 } = render(
            <TransactionTable
              transactions={[transaction]}
              onEdit={mockEdit}
              onDelete={mockDelete}
            />
          )

          // Extract date text from both renders
          const dateMatch1 = container1.textContent?.match(/\d{2}\/\d{2}\/\d{4}/)
          const dateMatch2 = container2.textContent?.match(/\d{2}\/\d{2}\/\d{4}/)

          // Should be the same
          expect(dateMatch1?.[0]).toBe(dateMatch2?.[0])
        }
      ),
      { numRuns: 100 }
    )
  })
})
