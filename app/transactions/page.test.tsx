/**
 * Unit tests for AllTransactionsPage
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import AllTransactionsPage from './page'

// Mock the components
vi.mock('@/app/_components/FilterPanel', () => ({
  default: ({ onFilterChange }: any) => (
    <div data-testid="filter-panel">
      <button onClick={() => onFilterChange({ category: 'groceries' })}>
        Apply Filter
      </button>
    </div>
  ),
}))

vi.mock('@/app/_components/TransactionTable', () => ({
  default: ({ transactions, onEdit, onDelete }: any) => (
    <div data-testid="transaction-table">
      {transactions.map((t: any) => (
        <div key={t.id} data-testid={`transaction-${t.id}`}>
          <span>{t.amount}</span>
          <button onClick={() => onEdit(t)}>Edit</button>
          <button onClick={() => onDelete(t.id)}>Delete</button>
        </div>
      ))}
    </div>
  ),
}))

vi.mock('@/app/_components/EditTransactionModal', () => ({
  default: ({ isOpen, transaction, onClose, onSave }: any) =>
    isOpen ? (
      <div data-testid="edit-modal">
        <span>Editing {transaction?.id}</span>
        <button onClick={onClose}>Close</button>
        <button onClick={onSave}>Save</button>
      </div>
    ) : null,
}))

vi.mock('@/app/_components/DeleteConfirmationModal', () => ({
  default: ({ isOpen, onConfirm, onCancel }: any) =>
    isOpen ? (
      <div data-testid="delete-modal">
        <button onClick={onCancel}>Cancel</button>
        <button onClick={onConfirm}>Confirm</button>
      </div>
    ) : null,
}))

// Mock Supabase client
const mockGetSession = vi.fn()
const mockSupabase = {
  auth: {
    getSession: mockGetSession,
  },
}

vi.mock('@/lib/supabaseClient', () => ({
  createClientSupabaseClient: () => mockSupabase,
}))

// Mock fetch
global.fetch = vi.fn()

describe('AllTransactionsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetSession.mockResolvedValue({
      data: {
        session: {
          access_token: 'mock-token',
          user: { id: 'user-123' },
        },
      },
    })
  })

  it('should render page with all components', async () => {
    // Mock successful fetch
    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          transactions: [],
          total: 0,
        },
      }),
    })

    render(<AllTransactionsPage />)

    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.queryByText(/loading/i)).not.toBeInTheDocument()
    })

    // Check that all main components are rendered
    expect(screen.getByText('All Transactions')).toBeInTheDocument()
    expect(screen.getByTestId('filter-panel')).toBeInTheDocument()
    expect(screen.getByText(/Sort by:/i)).toBeInTheDocument()
  })

  it('should display empty state when no transactions exist', async () => {
    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          transactions: [],
          total: 0,
        },
      }),
    })

    render(<AllTransactionsPage />)

    await waitFor(() => {
      expect(screen.getByText(/No transactions found/i)).toBeInTheDocument()
    })
  })

  it('should display transactions when data is available', async () => {
    const mockTransactions = [
      {
        id: 'txn-1',
        amount: 50.0,
        category: 'groceries',
        note: 'Weekly shopping',
        created_at: '2024-01-01T00:00:00Z',
      },
      {
        id: 'txn-2',
        amount: 25.0,
        category: 'dining',
        note: 'Lunch',
        created_at: '2024-01-02T00:00:00Z',
      },
    ]

    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          transactions: mockTransactions,
          total: 2,
        },
      }),
    })

    render(<AllTransactionsPage />)

    await waitFor(() => {
      expect(screen.getByTestId('transaction-txn-1')).toBeInTheDocument()
      expect(screen.getByTestId('transaction-txn-2')).toBeInTheDocument()
    })
  })

  it('should trigger data fetch when filter changes', async () => {
    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          transactions: [],
          total: 0,
        },
      }),
    })

    render(<AllTransactionsPage />)

    // Wait for initial fetch
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledTimes(1)
    })

    // Apply filter
    const filterButton = screen.getByText('Apply Filter')
    fireEvent.click(filterButton)

    // Should trigger another fetch
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledTimes(2)
    })

    // Verify the fetch includes the filter parameter
    const lastCall = (global.fetch as any).mock.calls[1][0]
    expect(lastCall).toContain('category=groceries')
  })

  it('should trigger data fetch when sort changes', async () => {
    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          transactions: [],
          total: 0,
        },
      }),
    })

    render(<AllTransactionsPage />)

    // Wait for initial fetch
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledTimes(1)
    })

    // Click amount sort button
    const amountButton = screen.getByText(/Amount/i)
    fireEvent.click(amountButton)

    // Should trigger another fetch
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledTimes(2)
    })

    // Verify the fetch includes the sort parameter
    const lastCall = (global.fetch as any).mock.calls[1][0]
    expect(lastCall).toContain('sortBy=amount')
  })

  it('should handle pagination controls correctly', async () => {
    const mockTransactions = Array.from({ length: 50 }, (_, i) => ({
      id: `txn-${i}`,
      amount: 10.0 * (i + 1),
      category: 'groceries',
      note: `Transaction ${i}`,
      created_at: '2024-01-01T00:00:00Z',
    }))

    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          transactions: mockTransactions,
          total: 150, // More than one page
        },
      }),
    })

    render(<AllTransactionsPage />)

    // Wait for data to load
    await waitFor(() => {
      expect(screen.getByTestId('transaction-txn-0')).toBeInTheDocument()
    })

    // Check pagination controls are present
    expect(screen.getByText('Next')).toBeInTheDocument()
    expect(screen.getByText('Previous')).toBeInTheDocument()

    // Click next page
    const nextButton = screen.getByText('Next')
    fireEvent.click(nextButton)

    // Should trigger fetch with new offset
    await waitFor(() => {
      const lastCall = (global.fetch as any).mock.calls.slice(-1)[0][0]
      expect(lastCall).toContain('offset=50')
    })
  })

  it('should open edit modal with correct transaction', async () => {
    const mockTransaction = {
      id: 'txn-1',
      amount: 50.0,
      category: 'groceries',
      note: 'Weekly shopping',
      created_at: '2024-01-01T00:00:00Z',
    }

    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          transactions: [mockTransaction],
          total: 1,
        },
      }),
    })

    render(<AllTransactionsPage />)

    // Wait for transaction to appear
    await waitFor(() => {
      expect(screen.getByTestId('transaction-txn-1')).toBeInTheDocument()
    })

    // Click edit button
    const editButton = screen.getByText('Edit')
    fireEvent.click(editButton)

    // Check modal is open with correct transaction
    await waitFor(() => {
      expect(screen.getByTestId('edit-modal')).toBeInTheDocument()
      expect(screen.getByText('Editing txn-1')).toBeInTheDocument()
    })
  })

  it('should open delete modal when delete button is clicked', async () => {
    const mockTransaction = {
      id: 'txn-1',
      amount: 50.0,
      category: 'groceries',
      note: 'Weekly shopping',
      created_at: '2024-01-01T00:00:00Z',
    }

    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          transactions: [mockTransaction],
          total: 1,
        },
      }),
    })

    render(<AllTransactionsPage />)

    // Wait for transaction to appear
    await waitFor(() => {
      expect(screen.getByTestId('transaction-txn-1')).toBeInTheDocument()
    })

    // Click delete button
    const deleteButton = screen.getByText('Delete')
    fireEvent.click(deleteButton)

    // Check modal is open
    await waitFor(() => {
      expect(screen.getByTestId('delete-modal')).toBeInTheDocument()
    })
  })

  it('should refresh data after successful edit', async () => {
    const mockTransaction = {
      id: 'txn-1',
      amount: 50.0,
      category: 'groceries',
      note: 'Weekly shopping',
      created_at: '2024-01-01T00:00:00Z',
    }

    ;(global.fetch as any).mockResolvedValue({
      ok: true,
      json: async () => ({
        data: {
          transactions: [mockTransaction],
          total: 1,
        },
      }),
    })

    render(<AllTransactionsPage />)

    // Wait for initial load
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledTimes(1)
    })

    // Open edit modal
    const editButton = screen.getByText('Edit')
    fireEvent.click(editButton)

    // Click save in modal
    await waitFor(() => {
      expect(screen.getByTestId('edit-modal')).toBeInTheDocument()
    })

    const saveButton = screen.getByText('Save')
    fireEvent.click(saveButton)

    // Should trigger refresh
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledTimes(2)
    })
  })
})
