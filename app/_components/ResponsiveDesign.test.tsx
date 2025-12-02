/**
 * Unit tests for responsive design behavior
 * Requirements: 13.1, 13.2, 13.4, 13.5
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import TransactionTable from './TransactionTable'
import EditTransactionModal from './EditTransactionModal'
import { Transaction } from '@/types'

// Mock Supabase client for EditTransactionModal
const mockGetSession = vi.fn()
vi.mock('@/lib/supabaseClient', () => ({
  createClientSupabaseClient: () => ({
    auth: {
      getSession: mockGetSession,
    },
  }),
}))

describe('Responsive Design Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetSession.mockResolvedValue({
      data: { session: { access_token: 'mock-token' } },
    })
  })

  describe('TransactionTable - Mobile Card Layout', () => {
    const sampleTransactions: Transaction[] = [
      {
        id: '1',
        amount: 50.0,
        category: 'groceries',
        note: 'Weekly shopping',
        mood: 'happy',
        created_at: '2024-01-15T10:00:00Z',
      },
      {
        id: '2',
        amount: -25.5,
        category: 'dining',
        note: 'Lunch with friends',
        mood: 'excited',
        created_at: '2024-01-14T12:30:00Z',
      },
    ]

    /**
     * Test: TransactionTable switches to card layout on mobile
     * Requirements: 13.1, 13.2
     */
    it('should have mobile card layout with md:hidden class', () => {
      const { container } = render(
        <TransactionTable
          transactions={sampleTransactions}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
        />
      )

      // Mobile card layout should exist with md:hidden class
      const mobileCards = container.querySelector('.md\\:hidden')
      expect(mobileCards).toBeInTheDocument()
      expect(mobileCards?.classList.contains('space-y-4')).toBe(true)
    })

    /**
     * Test: Desktop table layout is hidden on mobile
     * Requirements: 13.1, 13.2
     */
    it('should have desktop table layout with hidden md:block classes', () => {
      const { container } = render(
        <TransactionTable
          transactions={sampleTransactions}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
        />
      )

      // Desktop table should exist with hidden md:block classes
      const desktopTable = container.querySelector('.hidden.md\\:block')
      expect(desktopTable).toBeInTheDocument()
    })

    /**
     * Test: Mobile cards display all transaction information
     * Requirements: 13.1, 13.2
     */
    it('should display all transaction information in mobile cards', () => {
      const { container } = render(
        <TransactionTable
          transactions={sampleTransactions}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
        />
      )

      // Check mobile card structure exists
      const mobileCards = container.querySelector('.md\\:hidden')
      expect(mobileCards).toBeInTheDocument()

      // Verify transaction data is present
      expect(screen.getAllByText('groceries').length).toBeGreaterThan(0)
      expect(screen.getAllByText('dining').length).toBeGreaterThan(0)
      expect(screen.getAllByText('Weekly shopping').length).toBeGreaterThan(0)
    })

    /**
     * Test: Mobile cards have proper styling
     * Requirements: 13.1, 13.2
     */
    it('should have proper card styling for mobile layout', () => {
      const { container } = render(
        <TransactionTable
          transactions={sampleTransactions}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
        />
      )

      // Find mobile card containers
      const cards = container.querySelectorAll('.md\\:hidden .bg-white.border')
      expect(cards.length).toBe(sampleTransactions.length)

      // Check first card has proper classes
      const firstCard = cards[0]
      expect(firstCard.classList.contains('rounded-lg')).toBe(true)
      expect(firstCard.classList.contains('shadow-sm')).toBe(true)
      expect(firstCard.classList.contains('p-4')).toBe(true)
    })

    /**
     * Test: Mobile cards have action buttons
     * Requirements: 13.1, 13.2
     */
    it('should display edit and delete buttons in mobile cards', () => {
      render(
        <TransactionTable
          transactions={sampleTransactions}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
        />
      )

      // Should have edit and delete buttons for each transaction
      const editButtons = screen.getAllByLabelText(/edit transaction/i)
      const deleteButtons = screen.getAllByLabelText(/delete transaction/i)

      // Each transaction appears in both desktop and mobile views
      expect(editButtons.length).toBeGreaterThanOrEqual(sampleTransactions.length)
      expect(deleteButtons.length).toBeGreaterThanOrEqual(sampleTransactions.length)
    })
  })

  describe('EditTransactionModal - Full Screen on Mobile', () => {
    const mockTransaction: Transaction = {
      id: '123',
      amount: 50.75,
      category: 'Food & Dining',
      note: 'Lunch at cafe',
      created_at: '2024-01-15T12:00:00Z',
    }

    /**
     * Test: EditTransactionModal is full-screen on mobile
     * Requirements: 13.4, 13.5
     */
    it('should have full-screen styling on mobile', () => {
      const { container } = render(
        <EditTransactionModal
          transaction={mockTransaction}
          isOpen={true}
          onClose={vi.fn()}
          onSave={vi.fn()}
        />
      )

      // Find the modal container
      const modalBackdrop = container.querySelector('.fixed.inset-0')
      expect(modalBackdrop).toBeInTheDocument()

      // Check backdrop has no padding on mobile (p-0) and padding on desktop (md:p-4)
      expect(modalBackdrop?.classList.contains('p-0')).toBe(true)
      expect(modalBackdrop?.classList.contains('md:p-4')).toBe(true)
    })

    /**
     * Test: Modal content is full width and height on mobile
     * Requirements: 13.4, 13.5
     */
    it('should have full width and height on mobile', () => {
      const { container } = render(
        <EditTransactionModal
          transaction={mockTransaction}
          isOpen={true}
          onClose={vi.fn()}
          onSave={vi.fn()}
        />
      )

      // Find the modal content div
      const modalContent = container.querySelector('.bg-white.shadow-xl')
      expect(modalContent).toBeInTheDocument()

      // Check it has full width and height on mobile
      expect(modalContent?.classList.contains('w-full')).toBe(true)
      expect(modalContent?.classList.contains('h-full')).toBe(true)
      expect(modalContent?.classList.contains('md:h-auto')).toBe(true)
    })

    /**
     * Test: Modal has no border radius on mobile
     * Requirements: 13.4, 13.5
     */
    it('should have no border radius on mobile and rounded corners on desktop', () => {
      const { container } = render(
        <EditTransactionModal
          transaction={mockTransaction}
          isOpen={true}
          onClose={vi.fn()}
          onSave={vi.fn()}
        />
      )

      const modalContent = container.querySelector('.bg-white.shadow-xl')
      expect(modalContent).toBeInTheDocument()

      // Check border radius classes
      expect(modalContent?.classList.contains('rounded-none')).toBe(true)
      expect(modalContent?.classList.contains('md:rounded-lg')).toBe(true)
    })

    /**
     * Test: Modal has overflow-y-auto for scrolling
     * Requirements: 13.4, 13.5
     */
    it('should have vertical scrolling enabled', () => {
      const { container } = render(
        <EditTransactionModal
          transaction={mockTransaction}
          isOpen={true}
          onClose={vi.fn()}
          onSave={vi.fn()}
        />
      )

      const modalContent = container.querySelector('.bg-white.shadow-xl')
      expect(modalContent).toBeInTheDocument()
      expect(modalContent?.classList.contains('overflow-y-auto')).toBe(true)
    })

    /**
     * Test: Modal content is accessible on mobile
     * Requirements: 13.4, 13.5
     */
    it('should display all form fields on mobile', () => {
      render(
        <EditTransactionModal
          transaction={mockTransaction}
          isOpen={true}
          onClose={vi.fn()}
          onSave={vi.fn()}
        />
      )

      // Verify all form elements are present
      expect(screen.getByLabelText(/amount/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/category/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/note/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument()
    })

    /**
     * Test: Modal has proper max-width constraints
     * Requirements: 13.4, 13.5
     */
    it('should have responsive max-width classes', () => {
      const { container } = render(
        <EditTransactionModal
          transaction={mockTransaction}
          isOpen={true}
          onClose={vi.fn()}
          onSave={vi.fn()}
        />
      )

      const modalContent = container.querySelector('.bg-white.shadow-xl')
      expect(modalContent).toBeInTheDocument()

      // Check max-width classes
      expect(modalContent?.classList.contains('max-w-full')).toBe(true)
      expect(modalContent?.classList.contains('md:max-w-md')).toBe(true)
      expect(modalContent?.classList.contains('lg:max-w-lg')).toBe(true)
    })
  })

  describe('Layout Adjustments on Viewport Size Change', () => {
    /**
     * Test: Components use responsive Tailwind classes
     * Requirements: 13.5
     */
    it('should use Tailwind responsive breakpoint classes', () => {
      const { container: tableContainer } = render(
        <TransactionTable
          transactions={[
            {
              id: '1',
              amount: 50.0,
              category: 'test',
              created_at: '2024-01-15T10:00:00Z',
            },
          ]}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
        />
      )

      // Verify responsive classes are present
      const desktopTable = tableContainer.querySelector('.hidden.md\\:block')
      const mobileCards = tableContainer.querySelector('.md\\:hidden')

      expect(desktopTable).toBeInTheDocument()
      expect(mobileCards).toBeInTheDocument()
    })

    /**
     * Test: Modal adjusts based on viewport
     * Requirements: 13.5
     */
    it('should have viewport-responsive classes on modal', () => {
      const { container } = render(
        <EditTransactionModal
          transaction={{
            id: '1',
            amount: 50.0,
            category: 'test',
            created_at: '2024-01-15T10:00:00Z',
          }}
          isOpen={true}
          onClose={vi.fn()}
          onSave={vi.fn()}
        />
      )

      const modalBackdrop = container.querySelector('.fixed.inset-0')
      const modalContent = container.querySelector('.bg-white.shadow-xl')

      // Check for responsive padding
      expect(modalBackdrop?.classList.contains('p-0')).toBe(true)
      expect(modalBackdrop?.classList.contains('md:p-4')).toBe(true)

      // Check for responsive sizing
      expect(modalContent?.classList.contains('h-full')).toBe(true)
      expect(modalContent?.classList.contains('md:h-auto')).toBe(true)
    })
  })

  describe('Touch-Friendly Controls', () => {
    /**
     * Test: Mobile buttons have adequate touch targets
     * Requirements: 13.1, 13.2
     */
    it('should have touch-friendly button sizes in mobile cards', () => {
      const { container } = render(
        <TransactionTable
          transactions={[
            {
              id: '1',
              amount: 50.0,
              category: 'test',
              created_at: '2024-01-15T10:00:00Z',
            },
          ]}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
        />
      )

      // Find mobile card buttons
      const mobileSection = container.querySelector('.md\\:hidden')
      expect(mobileSection).toBeInTheDocument()

      // Buttons should have text labels on mobile for better touch targets
      const editButtons = screen.getAllByText('Edit')
      const deleteButtons = screen.getAllByText('Delete')

      expect(editButtons.length).toBeGreaterThan(0)
      expect(deleteButtons.length).toBeGreaterThan(0)
    })

    /**
     * Test: Form inputs are full width on mobile
     * Requirements: 13.4
     */
    it('should have full-width form inputs', () => {
      render(
        <EditTransactionModal
          transaction={{
            id: '1',
            amount: 50.0,
            category: 'test',
            created_at: '2024-01-15T10:00:00Z',
          }}
          isOpen={true}
          onClose={vi.fn()}
          onSave={vi.fn()}
        />
      )

      const amountInput = screen.getByLabelText(/amount/i)
      const categorySelect = screen.getByLabelText(/category/i)
      const noteTextarea = screen.getByLabelText(/note/i)

      // All inputs should have w-full class
      expect(amountInput.classList.contains('w-full')).toBe(true)
      expect(categorySelect.classList.contains('w-full')).toBe(true)
      expect(noteTextarea.classList.contains('w-full')).toBe(true)
    })
  })
})
