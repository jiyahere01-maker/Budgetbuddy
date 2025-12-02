import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import * as fc from 'fast-check'
import EditTransactionModal from './EditTransactionModal'
import { Transaction } from '@/types'

// Mock Supabase client
vi.mock('@/lib/supabaseClient', () => ({
  createClientSupabaseClient: () => ({
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: { session: { access_token: 'mock-token' } },
      }),
    },
  }),
}))

describe('EditTransactionModal - Property-Based Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  /**
   * Feature: transaction-history-module, Property 17: Edit modal pre-population
   * Validates: Requirements 6.2
   * 
   * For any transaction being edited, the edit modal should pre-populate
   * all fields with the current transaction values.
   */
  it('Property 17: Edit modal pre-population - all fields should be pre-populated with transaction values', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate random transactions
        fc.record({
          id: fc.uuid(),
          amount: fc.double({ min: 0.01, max: 10000, noNaN: true }),
          category: fc.constantFrom(
            'Food & Dining',
            'Shopping',
            'Entertainment',
            'Transportation',
            'Bills & Utilities',
            'Healthcare',
            'Travel',
            'Other'
          ),
          note: fc.option(fc.string({ minLength: 0, maxLength: 200 }), { nil: undefined }),
          created_at: fc.date().map(d => d.toISOString()),
        }),
        async (transaction: Transaction) => {
          const onClose = vi.fn()
          const onSave = vi.fn()

          const { unmount } = render(
            <EditTransactionModal
              transaction={transaction}
              isOpen={true}
              onClose={onClose}
              onSave={onSave}
            />
          )

          // Wait for the modal to render and populate
          await waitFor(() => {
            expect(screen.getByLabelText(/amount/i)).toBeInTheDocument()
          })

          // Verify amount field is pre-populated
          const amountInput = screen.getByLabelText(/amount/i) as HTMLInputElement
          expect(amountInput.value).toBe(transaction.amount.toString())

          // Verify category field is pre-populated
          const categorySelect = screen.getByLabelText(/category/i) as HTMLSelectElement
          expect(categorySelect.value).toBe(transaction.category)

          // Verify note field is pre-populated
          const noteTextarea = screen.getByLabelText(/note/i) as HTMLTextAreaElement
          expect(noteTextarea.value).toBe(transaction.note || '')

          // Clean up after each test
          unmount()
        }
      ),
      { numRuns: 100 }
    )
  })
})
