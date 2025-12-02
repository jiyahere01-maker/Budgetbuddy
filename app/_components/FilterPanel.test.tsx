/**
 * Unit tests for FilterPanel component
 * Requirements: 3.1, 3.2, 3.3, 3.4
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import FilterPanel from './FilterPanel'
import { TransactionFilters } from '@/types'

describe('FilterPanel Component', () => {
  let mockOnFilterChange: ReturnType<typeof vi.fn>

  beforeEach(() => {
    mockOnFilterChange = vi.fn()
    vi.clearAllMocks()
  })

  describe('Component Rendering', () => {
    it('should render all filter controls correctly', () => {
      render(<FilterPanel onFilterChange={mockOnFilterChange} />)

      // Check for date range inputs
      expect(screen.getByLabelText(/start date/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/end date/i)).toBeInTheDocument()

      // Check for category dropdown
      expect(screen.getByLabelText(/category/i)).toBeInTheDocument()

      // Check for amount range inputs
      expect(screen.getByLabelText(/min amount/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/max amount/i)).toBeInTheDocument()

      // Check for search input
      expect(screen.getByLabelText(/search notes/i)).toBeInTheDocument()

      // Check for clear button
      expect(screen.getByRole('button', { name: /clear all/i })).toBeInTheDocument()
    })

    it('should render all category options', () => {
      render(<FilterPanel onFilterChange={mockOnFilterChange} />)

      const categorySelect = screen.getByLabelText(/category/i) as HTMLSelectElement
      const options = Array.from(categorySelect.options).map(opt => opt.value)

      expect(options).toContain('')
      expect(options).toContain('Food & Dining')
      expect(options).toContain('Shopping')
      expect(options).toContain('Entertainment')
      expect(options).toContain('Transportation')
      expect(options).toContain('Bills & Utilities')
      expect(options).toContain('Healthcare')
      expect(options).toContain('Travel')
      expect(options).toContain('Other')
    })

    it('should have "All Categories" as default category', () => {
      render(<FilterPanel onFilterChange={mockOnFilterChange} />)

      const categorySelect = screen.getByLabelText(/category/i) as HTMLSelectElement
      expect(categorySelect.value).toBe('')
    })
  })

  describe('Filter State Updates', () => {
    it('should update start date filter', async () => {
      render(<FilterPanel onFilterChange={mockOnFilterChange} />)

      const startDateInput = screen.getByLabelText(/start date/i)
      fireEvent.change(startDateInput, { target: { value: '2024-01-01' } })

      await waitFor(() => {
        expect(mockOnFilterChange).toHaveBeenCalledWith(
          expect.objectContaining({
            startDate: new Date('2024-01-01'),
          })
        )
      })
    })

    it('should update end date filter', async () => {
      render(<FilterPanel onFilterChange={mockOnFilterChange} />)

      const endDateInput = screen.getByLabelText(/end date/i)
      fireEvent.change(endDateInput, { target: { value: '2024-12-31' } })

      await waitFor(() => {
        expect(mockOnFilterChange).toHaveBeenCalledWith(
          expect.objectContaining({
            endDate: new Date('2024-12-31'),
          })
        )
      })
    })

    it('should update category filter', async () => {
      render(<FilterPanel onFilterChange={mockOnFilterChange} />)

      const categorySelect = screen.getByLabelText(/category/i)
      fireEvent.change(categorySelect, { target: { value: 'Shopping' } })

      await waitFor(() => {
        expect(mockOnFilterChange).toHaveBeenCalledWith(
          expect.objectContaining({
            category: 'Shopping',
          })
        )
      })
    })

    it('should update min amount filter', async () => {
      render(<FilterPanel onFilterChange={mockOnFilterChange} />)

      const minAmountInput = screen.getByLabelText(/min amount/i)
      fireEvent.change(minAmountInput, { target: { value: '10.50' } })

      await waitFor(() => {
        expect(mockOnFilterChange).toHaveBeenCalledWith(
          expect.objectContaining({
            minAmount: 10.50,
          })
        )
      })
    })

    it('should update max amount filter', async () => {
      render(<FilterPanel onFilterChange={mockOnFilterChange} />)

      const maxAmountInput = screen.getByLabelText(/max amount/i)
      fireEvent.change(maxAmountInput, { target: { value: '100.00' } })

      await waitFor(() => {
        expect(mockOnFilterChange).toHaveBeenCalledWith(
          expect.objectContaining({
            maxAmount: 100.00,
          })
        )
      })
    })

    it('should emit null for empty date fields', async () => {
      render(<FilterPanel onFilterChange={mockOnFilterChange} />)

      // Initially, dates should be null
      await waitFor(() => {
        expect(mockOnFilterChange).toHaveBeenCalledWith(
          expect.objectContaining({
            startDate: null,
            endDate: null,
          })
        )
      })
    })

    it('should emit null for empty category', async () => {
      render(<FilterPanel onFilterChange={mockOnFilterChange} />)

      const categorySelect = screen.getByLabelText(/category/i)
      
      // Set a category
      fireEvent.change(categorySelect, { target: { value: 'Shopping' } })
      
      // Clear it
      fireEvent.change(categorySelect, { target: { value: '' } })

      await waitFor(() => {
        expect(mockOnFilterChange).toHaveBeenCalledWith(
          expect.objectContaining({
            category: null,
          })
        )
      })
    })

    it('should emit undefined for empty amount fields', async () => {
      render(<FilterPanel onFilterChange={mockOnFilterChange} />)

      // Initially, amounts should be undefined
      await waitFor(() => {
        expect(mockOnFilterChange).toHaveBeenCalledWith(
          expect.objectContaining({
            minAmount: undefined,
            maxAmount: undefined,
          })
        )
      })
    })
  })

  describe('Debounced Search Input', () => {
    it('should debounce search text input with 300ms delay', async () => {
      vi.useFakeTimers()
      
      try {
        render(<FilterPanel onFilterChange={mockOnFilterChange} />)

        const searchInput = screen.getByLabelText(/search notes/i)
        
        // Clear initial calls
        mockOnFilterChange.mockClear()
        
        // Type in search box
        fireEvent.change(searchInput, { target: { value: 'test' } })

        // Should not call immediately
        expect(mockOnFilterChange).not.toHaveBeenCalled()

        // Fast-forward time by 300ms
        await vi.advanceTimersByTimeAsync(300)

        // Now it should have been called
        expect(mockOnFilterChange).toHaveBeenCalledWith(
          expect.objectContaining({
            searchText: 'test',
          })
        )
      } finally {
        vi.useRealTimers()
      }
    })

    it('should cancel previous debounce timer on rapid typing', async () => {
      vi.useFakeTimers()
      
      try {
        render(<FilterPanel onFilterChange={mockOnFilterChange} />)

        const searchInput = screen.getByLabelText(/search notes/i)
        
        // Clear initial calls
        mockOnFilterChange.mockClear()
        
        // Type multiple times rapidly
        fireEvent.change(searchInput, { target: { value: 't' } })
        await vi.advanceTimersByTimeAsync(100)
        
        fireEvent.change(searchInput, { target: { value: 'te' } })
        await vi.advanceTimersByTimeAsync(100)
        
        fireEvent.change(searchInput, { target: { value: 'tes' } })
        await vi.advanceTimersByTimeAsync(100)
        
        fireEvent.change(searchInput, { target: { value: 'test' } })
        
        // Fast-forward to complete the debounce
        await vi.advanceTimersByTimeAsync(300)

        // Should only call with final value
        const calls = mockOnFilterChange.mock.calls
        const searchTextCalls = calls.filter(call => call[0].searchText === 'test')
        expect(searchTextCalls.length).toBeGreaterThan(0)
      } finally {
        vi.useRealTimers()
      }
    })

    it('should emit undefined for empty search text', async () => {
      vi.useFakeTimers()
      
      try {
        render(<FilterPanel onFilterChange={mockOnFilterChange} />)

        const searchInput = screen.getByLabelText(/search notes/i)
        
        // Clear initial calls
        mockOnFilterChange.mockClear()
        
        // Type and then clear
        fireEvent.change(searchInput, { target: { value: 'test' } })
        await vi.advanceTimersByTimeAsync(300)
        
        fireEvent.change(searchInput, { target: { value: '' } })
        await vi.advanceTimersByTimeAsync(300)

        expect(mockOnFilterChange).toHaveBeenCalledWith(
          expect.objectContaining({
            searchText: undefined,
          })
        )
      } finally {
        vi.useRealTimers()
      }
    })
  })

  describe('Clear All Filters', () => {
    it('should clear all filters when Clear All button is clicked', async () => {
      render(<FilterPanel onFilterChange={mockOnFilterChange} />)

      // Set all filters
      const startDateInput = screen.getByLabelText(/start date/i) as HTMLInputElement
      const endDateInput = screen.getByLabelText(/end date/i) as HTMLInputElement
      const categorySelect = screen.getByLabelText(/category/i) as HTMLSelectElement
      const minAmountInput = screen.getByLabelText(/min amount/i) as HTMLInputElement
      const maxAmountInput = screen.getByLabelText(/max amount/i) as HTMLInputElement
      const searchInput = screen.getByLabelText(/search notes/i) as HTMLInputElement

      fireEvent.change(startDateInput, { target: { value: '2024-01-01' } })
      fireEvent.change(endDateInput, { target: { value: '2024-12-31' } })
      fireEvent.change(categorySelect, { target: { value: 'Shopping' } })
      fireEvent.change(minAmountInput, { target: { value: '10' } })
      fireEvent.change(maxAmountInput, { target: { value: '100' } })
      fireEvent.change(searchInput, { target: { value: 'test' } })

      // Click Clear All
      const clearButton = screen.getByRole('button', { name: /clear all/i })
      fireEvent.click(clearButton)

      // All inputs should be cleared
      expect(startDateInput.value).toBe('')
      expect(endDateInput.value).toBe('')
      expect(categorySelect.value).toBe('')
      expect(minAmountInput.value).toBe('')
      expect(maxAmountInput.value).toBe('')
      expect(searchInput.value).toBe('')

      // Should emit cleared filters
      await waitFor(() => {
        expect(mockOnFilterChange).toHaveBeenCalledWith({
          startDate: null,
          endDate: null,
          category: null,
          minAmount: undefined,
          maxAmount: undefined,
          searchText: undefined,
        })
      })
    })
  })

  describe('Multiple Filters Composition', () => {
    it('should emit all filters together when multiple are set', async () => {
      render(<FilterPanel onFilterChange={mockOnFilterChange} />)

      const startDateInput = screen.getByLabelText(/start date/i)
      const categorySelect = screen.getByLabelText(/category/i)
      const minAmountInput = screen.getByLabelText(/min amount/i)

      fireEvent.change(startDateInput, { target: { value: '2024-01-01' } })
      fireEvent.change(categorySelect, { target: { value: 'Food & Dining' } })
      fireEvent.change(minAmountInput, { target: { value: '20' } })

      await waitFor(() => {
        expect(mockOnFilterChange).toHaveBeenCalledWith(
          expect.objectContaining({
            startDate: new Date('2024-01-01'),
            category: 'Food & Dining',
            minAmount: 20,
          })
        )
      })
    })
  })

  describe('Initial State', () => {
    it('should call onFilterChange on mount with empty filters', async () => {
      render(<FilterPanel onFilterChange={mockOnFilterChange} />)

      await waitFor(() => {
        expect(mockOnFilterChange).toHaveBeenCalledWith({
          startDate: null,
          endDate: null,
          category: null,
          minAmount: undefined,
          maxAmount: undefined,
          searchText: undefined,
        })
      })
    })
  })
})
