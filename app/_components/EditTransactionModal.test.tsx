import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import EditTransactionModal from './EditTransactionModal'
import { Transaction } from '@/types'

// Mock Supabase client
const mockGetSession = vi.fn()
vi.mock('@/lib/supabaseClient', () => ({
  createClientSupabaseClient: () => ({
    auth: {
      getSession: mockGetSession,
    },
  }),
}))

// Mock fetch
global.fetch = vi.fn()

describe('EditTransactionModal', () => {
  const mockTransaction: Transaction = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    amount: 50.75,
    category: 'Food & Dining',
    note: 'Lunch at cafe',
    created_at: '2024-01-15T12:00:00Z',
  }

  const mockOnClose = vi.fn()
  const mockOnSave = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetSession.mockResolvedValue({
      data: { session: { access_token: 'mock-token' } },
    })
    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({ data: mockTransaction }),
    })
  })

  /**
   * Test: Modal opens with pre-populated fields
   * Requirements: 6.1, 6.2
   */
  it('should open modal with pre-populated fields', () => {
    render(
      <EditTransactionModal
        transaction={mockTransaction}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    // Check modal is visible
    expect(screen.getByText('Edit Transaction')).toBeInTheDocument()

    // Check fields are pre-populated
    const amountInput = screen.getByLabelText(/amount/i) as HTMLInputElement
    expect(amountInput.value).toBe('50.75')

    const categorySelect = screen.getByLabelText(/category/i) as HTMLSelectElement
    expect(categorySelect.value).toBe('Food & Dining')

    const noteTextarea = screen.getByLabelText(/note/i) as HTMLTextAreaElement
    expect(noteTextarea.value).toBe('Lunch at cafe')
  })

  /**
   * Test: Amount validation
   * Requirements: 6.4
   */
  it('should validate amount is a positive number', async () => {
    const user = userEvent.setup()

    render(
      <EditTransactionModal
        transaction={mockTransaction}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    const amountInput = screen.getByLabelText(/amount/i)
    const submitButton = screen.getByRole('button', { name: /save changes/i })

    // Test invalid amount (negative)
    await user.clear(amountInput)
    await user.type(amountInput, '-10')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/amount must be a valid positive number/i)).toBeInTheDocument()
    })

    // Test invalid amount (zero)
    await user.clear(amountInput)
    await user.type(amountInput, '0')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/amount must be a valid positive number/i)).toBeInTheDocument()
    })

    // Test invalid amount (non-numeric)
    await user.clear(amountInput)
    await user.type(amountInput, 'abc')
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/amount must be a valid positive number/i)).toBeInTheDocument()
    })

    // Verify fetch was not called
    expect(global.fetch).not.toHaveBeenCalled()
  })

  /**
   * Test: Submit button disabled during loading
   * Requirements: 6.5
   */
  it('should disable submit button during loading', async () => {
    const user = userEvent.setup()

    // Mock a slow API response
    ;(global.fetch as any).mockImplementation(
      () =>
        new Promise((resolve) =>
          setTimeout(
            () =>
              resolve({
                ok: true,
                json: async () => ({ data: mockTransaction }),
              }),
            100
          )
        )
    )

    render(
      <EditTransactionModal
        transaction={mockTransaction}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    const submitButton = screen.getByRole('button', { name: /save changes/i })
    const cancelButton = screen.getByRole('button', { name: /cancel/i })

    // Submit the form
    await user.click(submitButton)

    // Check button is disabled and shows loading state
    await waitFor(() => {
      expect(submitButton).toBeDisabled()
      expect(submitButton).toHaveTextContent(/saving/i)
      expect(cancelButton).toBeDisabled()
    })

    // Wait for completion
    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalled()
      expect(mockOnSave).toHaveBeenCalled()
    })
  })

  /**
   * Test: Error display on failure
   * Requirements: 6.5
   */
  it('should display error message on failure', async () => {
    const user = userEvent.setup()

    // Mock API error
    ;(global.fetch as any).mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Failed to update transaction' }),
    })

    render(
      <EditTransactionModal
        transaction={mockTransaction}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    const submitButton = screen.getByRole('button', { name: /save changes/i })

    // Submit the form
    await user.click(submitButton)

    // Check error message is displayed
    await waitFor(() => {
      expect(screen.getByText(/failed to update transaction/i)).toBeInTheDocument()
    })

    // Modal should not close on error
    expect(mockOnClose).not.toHaveBeenCalled()
    expect(mockOnSave).not.toHaveBeenCalled()
  })

  /**
   * Test: Modal does not render when closed
   */
  it('should not render when isOpen is false', () => {
    render(
      <EditTransactionModal
        transaction={mockTransaction}
        isOpen={false}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    expect(screen.queryByText('Edit Transaction')).not.toBeInTheDocument()
  })

  /**
   * Test: Cancel button closes modal
   */
  it('should close modal when cancel button is clicked', async () => {
    const user = userEvent.setup()

    render(
      <EditTransactionModal
        transaction={mockTransaction}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    const cancelButton = screen.getByRole('button', { name: /cancel/i })
    await user.click(cancelButton)

    expect(mockOnClose).toHaveBeenCalled()
    expect(mockOnSave).not.toHaveBeenCalled()
  })

  /**
   * Test: Close button closes modal
   */
  it('should close modal when close icon is clicked', async () => {
    const user = userEvent.setup()

    render(
      <EditTransactionModal
        transaction={mockTransaction}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    const closeButton = screen.getByLabelText(/close modal/i)
    await user.click(closeButton)

    expect(mockOnClose).toHaveBeenCalled()
  })

  /**
   * Test: Successful update closes modal and triggers onSave
   * Requirements: 6.4, 6.5
   */
  it('should close modal and trigger onSave on successful update', async () => {
    const user = userEvent.setup()

    render(
      <EditTransactionModal
        transaction={mockTransaction}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    const amountInput = screen.getByLabelText(/amount/i)
    const submitButton = screen.getByRole('button', { name: /save changes/i })

    // Modify amount
    await user.clear(amountInput)
    await user.type(amountInput, '75.50')

    // Submit
    await user.click(submitButton)

    // Verify API was called with correct data
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/transactions/update',
        expect.objectContaining({
          method: 'PUT',
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            Authorization: 'Bearer mock-token',
          }),
          body: JSON.stringify({
            id: mockTransaction.id,
            amount: 75.5,
            category: 'Food & Dining',
            note: 'Lunch at cafe',
          }),
        })
      )
    })

    // Verify callbacks were called
    await waitFor(() => {
      expect(mockOnClose).toHaveBeenCalled()
      expect(mockOnSave).toHaveBeenCalled()
    })
  })

  /**
   * Test: Handle missing transaction ID
   */
  it('should show error when transaction ID is missing', async () => {
    const user = userEvent.setup()

    const transactionWithoutId: Transaction = {
      amount: 50.75,
      category: 'Food & Dining',
    }

    render(
      <EditTransactionModal
        transaction={transactionWithoutId}
        isOpen={true}
        onClose={mockOnClose}
        onSave={mockOnSave}
      />
    )

    const submitButton = screen.getByRole('button', { name: /save changes/i })
    await user.click(submitButton)

    await waitFor(() => {
      expect(screen.getByText(/transaction id is missing/i)).toBeInTheDocument()
    })

    expect(global.fetch).not.toHaveBeenCalled()
  })
})
