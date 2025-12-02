/**
 * Unit tests for RecentTransactions component
 * Requirements: 1.1, 1.2, 1.4, 1.5
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import RecentTransactions from './RecentTransactions'
import { Transaction } from '@/types'

// Mock fetch globally
global.fetch = vi.fn()

// Mock supabaseClient
vi.mock('@/lib/supabaseClient', () => ({
  createClientSupabaseClient: () => ({
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: {
          session: {
            access_token: 'mock-token'
          }
        }
      })
    }
  })
}))

describe('RecentTransactions Component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Component Rendering with Different Transaction Counts', () => {
    it('should render with 0 transactions and show empty state', async () => {
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            transactions: [],
            total: 0
          }
        })
      })

      render(<RecentTransactions />)

      // Should show loading initially
      expect(screen.getByText(/recent transactions/i)).toBeInTheDocument()

      // Wait for empty state
      await waitFor(() => {
        expect(screen.getByText(/no transactions yet/i)).toBeInTheDocument()
      })
    })

    it('should render with 1 transaction', async () => {
      const mockTransactions: Transaction[] = [
        {
          id: '1',
          amount: 50.00,
          category: 'Food & Dining',
          note: 'Lunch',
          mood: 'happy',
          created_at: new Date().toISOString()
        }
      ]

      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            transactions: mockTransactions,
            total: 1
          }
        })
      })

      render(<RecentTransactions />)

      await waitFor(() => {
        expect(screen.getByText('Food & Dining')).toBeInTheDocument()
        expect(screen.getByText('$50.00')).toBeInTheDocument()
        expect(screen.getByText('Lunch')).toBeInTheDocument()
      })
    })

    it('should render with 3 transactions', async () => {
      const mockTransactions: Transaction[] = [
        {
          id: '1',
          amount: 50.00,
          category: 'Food & Dining',
          note: 'Lunch',
          mood: 'happy',
          created_at: new Date().toISOString()
        },
        {
          id: '2',
          amount: 100.00,
          category: 'Shopping',
          note: 'Clothes',
          mood: 'excited',
          created_at: new Date().toISOString()
        },
        {
          id: '3',
          amount: 25.00,
          category: 'Transportation',
          note: 'Uber',
          mood: 'neutral',
          created_at: new Date().toISOString()
        }
      ]

      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            transactions: mockTransactions,
            total: 3
          }
        })
      })

      render(<RecentTransactions />)

      await waitFor(() => {
        expect(screen.getByText('Food & Dining')).toBeInTheDocument()
        expect(screen.getByText('Shopping')).toBeInTheDocument()
        expect(screen.getByText('Transportation')).toBeInTheDocument()
      })
    })

    it('should render with 5 transactions', async () => {
      const mockTransactions: Transaction[] = [
        {
          id: '1',
          amount: 50.00,
          category: 'Food & Dining',
          note: 'Lunch',
          mood: 'happy',
          created_at: new Date().toISOString()
        },
        {
          id: '2',
          amount: 100.00,
          category: 'Shopping',
          note: 'Clothes',
          mood: 'excited',
          created_at: new Date().toISOString()
        },
        {
          id: '3',
          amount: 25.00,
          category: 'Transportation',
          note: 'Uber',
          mood: 'neutral',
          created_at: new Date().toISOString()
        },
        {
          id: '4',
          amount: 75.00,
          category: 'Entertainment',
          note: 'Movie',
          mood: 'happy',
          created_at: new Date().toISOString()
        },
        {
          id: '5',
          amount: 200.00,
          category: 'Bills & Utilities',
          note: 'Electric bill',
          mood: 'stress',
          created_at: new Date().toISOString()
        }
      ]

      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            transactions: mockTransactions,
            total: 5
          }
        })
      })

      render(<RecentTransactions />)

      await waitFor(() => {
        expect(screen.getByText('Food & Dining')).toBeInTheDocument()
        expect(screen.getByText('Shopping')).toBeInTheDocument()
        expect(screen.getByText('Transportation')).toBeInTheDocument()
        expect(screen.getByText('Entertainment')).toBeInTheDocument()
        expect(screen.getByText('Bills & Utilities')).toBeInTheDocument()
      })
    })
  })

  describe('Loading State', () => {
    it('should display loading skeleton during fetch', async () => {
      // Create a promise that we can control
      let resolvePromise: (value: any) => void
      const fetchPromise = new Promise((resolve) => {
        resolvePromise = resolve
      })

      ;(fetch as any).mockReturnValueOnce(fetchPromise)

      render(<RecentTransactions />)

      // Should show loading skeleton
      expect(screen.getByText(/recent transactions/i)).toBeInTheDocument()
      
      // Check for skeleton elements (animated pulse divs)
      const skeletons = document.querySelectorAll('.animate-pulse')
      expect(skeletons.length).toBeGreaterThan(0)

      // Resolve the promise
      resolvePromise!({
        ok: true,
        json: async () => ({
          data: {
            transactions: [],
            total: 0
          }
        })
      })

      // Wait for loading to complete
      await waitFor(() => {
        expect(screen.getByText(/no transactions yet/i)).toBeInTheDocument()
      })
    })
  })

  describe('Empty State', () => {
    it('should display empty state message when no transactions exist', async () => {
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            transactions: [],
            total: 0
          }
        })
      })

      render(<RecentTransactions />)

      await waitFor(() => {
        expect(screen.getByText(/no transactions yet/i)).toBeInTheDocument()
        expect(screen.getByText(/add your first transaction above/i)).toBeInTheDocument()
      })
    })
  })

  describe('Error State', () => {
    it('should display error message when fetch fails', async () => {
      ;(fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          error: 'Failed to load transactions'
        })
      })

      render(<RecentTransactions />)

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/failed to load transactions/i)
      })
    })

    it('should display error message when network error occurs', async () => {
      ;(fetch as any).mockRejectedValueOnce(new Error('Network error'))

      render(<RecentTransactions />)

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/network error/i)
      })
    })

    it('should display error message when authentication fails', async () => {
      ;(fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          error: 'Authentication required'
        })
      })

      render(<RecentTransactions />)

      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/authentication required/i)
      })
    })
  })

  describe('Transaction Display', () => {
    it('should display all transaction fields correctly', async () => {
      const mockTransactions: Transaction[] = [
        {
          id: '1',
          amount: 123.45,
          category: 'Food & Dining',
          note: 'Dinner at restaurant',
          mood: 'happy',
          created_at: '2024-01-15T12:00:00Z'
        }
      ]

      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            transactions: mockTransactions,
            total: 1
          }
        })
      })

      render(<RecentTransactions />)

      await waitFor(() => {
        // Check amount is formatted
        expect(screen.getByText('$123.45')).toBeInTheDocument()
        
        // Check category
        expect(screen.getByText('Food & Dining')).toBeInTheDocument()
        
        // Check note
        expect(screen.getByText('Dinner at restaurant')).toBeInTheDocument()
        
        // Check date is formatted (should contain date parts)
        const dateElement = screen.getByText(/01\/15\/2024/i)
        expect(dateElement).toBeInTheDocument()
      })
    })

    it('should display transaction without note', async () => {
      const mockTransactions: Transaction[] = [
        {
          id: '1',
          amount: 50.00,
          category: 'Shopping',
          mood: 'neutral',
          created_at: new Date().toISOString()
        }
      ]

      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            transactions: mockTransactions,
            total: 1
          }
        })
      })

      render(<RecentTransactions />)

      await waitFor(() => {
        expect(screen.getByText('Shopping')).toBeInTheDocument()
        expect(screen.getByText('$50.00')).toBeInTheDocument()
        // Note should not be displayed
      })
    })

    it('should display mood emoji for transactions', async () => {
      const mockTransactions: Transaction[] = [
        {
          id: '1',
          amount: 50.00,
          category: 'Food & Dining',
          mood: 'happy',
          created_at: new Date().toISOString()
        }
      ]

      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            transactions: mockTransactions,
            total: 1
          }
        })
      })

      render(<RecentTransactions />)

      await waitFor(() => {
        // Check for emoji (happy emoji is 😊)
        expect(screen.getByText('😊')).toBeInTheDocument()
      })
    })

    it('should display negative amounts in red', async () => {
      const mockTransactions: Transaction[] = [
        {
          id: '1',
          amount: -50.00,
          category: 'Refund',
          created_at: new Date().toISOString()
        }
      ]

      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            transactions: mockTransactions,
            total: 1
          }
        })
      })

      render(<RecentTransactions />)

      await waitFor(() => {
        const amountElement = screen.getByText('-$50.00')
        expect(amountElement).toBeInTheDocument()
        expect(amountElement.className).toContain('text-red-600')
      })
    })
  })

  describe('Refresh Functionality', () => {
    it('should refetch transactions when refreshTrigger changes', async () => {
      const mockTransactions: Transaction[] = [
        {
          id: '1',
          amount: 50.00,
          category: 'Food & Dining',
          created_at: new Date().toISOString()
        }
      ]

      ;(fetch as any).mockResolvedValue({
        ok: true,
        json: async () => ({
          data: {
            transactions: mockTransactions,
            total: 1
          }
        })
      })

      const { rerender } = render(<RecentTransactions refreshTrigger={1} />)

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledTimes(1)
      })

      // Change refreshTrigger
      rerender(<RecentTransactions refreshTrigger={2} />)

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledTimes(2)
      })
    })
  })

  describe('API Call', () => {
    it('should call API with correct parameters', async () => {
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            transactions: [],
            total: 0
          }
        })
      })

      render(<RecentTransactions />)

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith(
          '/api/transactions?limit=5',
          expect.objectContaining({
            method: 'GET',
            headers: {
              'Authorization': 'Bearer mock-token'
            }
          })
        )
      })
    })
  })
})
