/**
 * Unit tests for TransactionForm component
 * Requirements: 3.1
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import TransactionForm from './TransactionForm'

// Mock fetch globally
global.fetch = vi.fn()

describe('TransactionForm Component', () => {
  beforeEach(() => {
    // Reset fetch mock before each test
    vi.clearAllMocks()
  })

  describe('Component Rendering', () => {
    it('should render correctly with all form fields', () => {
      render(<TransactionForm />)

      // Check for amount input
      expect(screen.getByLabelText(/amount/i)).toBeInTheDocument()
      
      // Check for category dropdown
      expect(screen.getByLabelText(/category/i)).toBeInTheDocument()
      
      // Check for note textarea
      expect(screen.getByLabelText(/note/i)).toBeInTheDocument()
      
      // Check for submit button
      expect(screen.getByRole('button', { name: /add transaction/i })).toBeInTheDocument()
    })

    it('should render all category options', () => {
      render(<TransactionForm />)
      
      const categorySelect = screen.getByLabelText(/category/i) as HTMLSelectElement
      const options = Array.from(categorySelect.options).map(opt => opt.value)
      
      expect(options).toContain('Food & Dining')
      expect(options).toContain('Shopping')
      expect(options).toContain('Entertainment')
      expect(options).toContain('Transportation')
      expect(options).toContain('Bills & Utilities')
      expect(options).toContain('Healthcare')
      expect(options).toContain('Travel')
      expect(options).toContain('Other')
    })

    it('should have Food & Dining as default category', () => {
      render(<TransactionForm />)
      
      const categorySelect = screen.getByLabelText(/category/i) as HTMLSelectElement
      expect(categorySelect.value).toBe('Food & Dining')
    })
  })

  describe('Amount Validation', () => {
    it('should reject non-numeric input', async () => {
      render(<TransactionForm />)
      
      const amountInput = screen.getByLabelText(/amount/i)
      const submitButton = screen.getByRole('button', { name: /add transaction/i })
      
      // Enter non-numeric value
      fireEvent.change(amountInput, { target: { value: 'abc' } })
      fireEvent.click(submitButton)
      
      // Should show validation error
      await waitFor(() => {
        expect(screen.getByText(/amount must be a valid positive number/i)).toBeInTheDocument()
      })
      
      // Should not call API
      expect(fetch).not.toHaveBeenCalled()
    })

    it('should reject negative amounts', async () => {
      render(<TransactionForm />)
      
      const amountInput = screen.getByLabelText(/amount/i)
      const submitButton = screen.getByRole('button', { name: /add transaction/i })
      
      // Enter negative value
      fireEvent.change(amountInput, { target: { value: '-50' } })
      fireEvent.click(submitButton)
      
      // Should show validation error
      await waitFor(() => {
        expect(screen.getByText(/amount must be a valid positive number/i)).toBeInTheDocument()
      })
      
      // Should not call API
      expect(fetch).not.toHaveBeenCalled()
    })

    it('should reject zero amount', async () => {
      render(<TransactionForm />)
      
      const amountInput = screen.getByLabelText(/amount/i)
      const submitButton = screen.getByRole('button', { name: /add transaction/i })
      
      // Enter zero
      fireEvent.change(amountInput, { target: { value: '0' } })
      fireEvent.click(submitButton)
      
      // Should show validation error
      await waitFor(() => {
        expect(screen.getByText(/amount must be a valid positive number/i)).toBeInTheDocument()
      })
      
      // Should not call API
      expect(fetch).not.toHaveBeenCalled()
    })

    it('should accept valid positive numeric amounts', async () => {
      const mockResponse = {
        data: {
          id: '123',
          amount: 50.00,
          category: 'Food & Dining',
          note: 'Test note',
          is_impulse: false,
          created_at: new Date().toISOString()
        }
      }
      
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      })
      
      render(<TransactionForm />)
      
      const amountInput = screen.getByLabelText(/amount/i)
      const noteInput = screen.getByLabelText(/note/i)
      const submitButton = screen.getByRole('button', { name: /add transaction/i })
      
      // Enter valid amount
      fireEvent.change(amountInput, { target: { value: '50.00' } })
      fireEvent.change(noteInput, { target: { value: 'Test note' } })
      fireEvent.click(submitButton)
      
      // Should call API
      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/transactions', expect.objectContaining({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: 50.00,
            category: 'Food & Dining',
            note: 'Test note'
          })
        }))
      })
    })
  })

  describe('Form Submission', () => {
    it('should submit form with valid input', async () => {
      const mockResponse = {
        data: {
          id: '123',
          amount: 75.50,
          category: 'Shopping',
          note: 'Bought new shoes',
          is_impulse: false,
          created_at: new Date().toISOString()
        }
      }
      
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      })
      
      render(<TransactionForm />)
      
      const amountInput = screen.getByLabelText(/amount/i)
      const categorySelect = screen.getByLabelText(/category/i)
      const noteInput = screen.getByLabelText(/note/i)
      const submitButton = screen.getByRole('button', { name: /add transaction/i })
      
      // Fill form
      fireEvent.change(amountInput, { target: { value: '75.50' } })
      fireEvent.change(categorySelect, { target: { value: 'Shopping' } })
      fireEvent.change(noteInput, { target: { value: 'Bought new shoes' } })
      
      // Submit
      fireEvent.click(submitButton)
      
      // Should show loading state
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /saving/i })).toBeInTheDocument()
      })
      
      // Should call API with correct data
      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/transactions', expect.objectContaining({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: 75.50,
            category: 'Shopping',
            note: 'Bought new shoes'
          })
        }))
      })
    })

    it('should clear form after successful submission', async () => {
      const mockResponse = {
        data: {
          id: '123',
          amount: 25.00,
          category: 'Food & Dining',
          is_impulse: false,
          created_at: new Date().toISOString()
        }
      }
      
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      })
      
      render(<TransactionForm />)
      
      const amountInput = screen.getByLabelText(/amount/i) as HTMLInputElement
      const categorySelect = screen.getByLabelText(/category/i) as HTMLSelectElement
      const noteInput = screen.getByLabelText(/note/i) as HTMLTextAreaElement
      const submitButton = screen.getByRole('button', { name: /add transaction/i })
      
      // Fill form
      fireEvent.change(amountInput, { target: { value: '25.00' } })
      fireEvent.change(categorySelect, { target: { value: 'Shopping' } })
      fireEvent.change(noteInput, { target: { value: 'Test note' } })
      
      // Submit
      fireEvent.click(submitButton)
      
      // Wait for submission to complete
      await waitFor(() => {
        expect(fetch).toHaveBeenCalled()
      })
      
      // Form should be cleared
      await waitFor(() => {
        expect(amountInput.value).toBe('')
        expect(categorySelect.value).toBe('Food & Dining') // Reset to default
        expect(noteInput.value).toBe('')
      })
    })

    it('should call onSaved callback after successful submission', async () => {
      const mockResponse = {
        data: {
          id: '123',
          amount: 100.00,
          category: 'Entertainment',
          is_impulse: false,
          created_at: new Date().toISOString()
        }
      }
      
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      })
      
      const onSaved = vi.fn()
      render(<TransactionForm onSaved={onSaved} />)
      
      const amountInput = screen.getByLabelText(/amount/i)
      const submitButton = screen.getByRole('button', { name: /add transaction/i })
      
      // Fill and submit
      fireEvent.change(amountInput, { target: { value: '100.00' } })
      fireEvent.click(submitButton)
      
      // Callback should be called
      await waitFor(() => {
        expect(onSaved).toHaveBeenCalledTimes(1)
      })
    })

    it('should omit empty note from request', async () => {
      const mockResponse = {
        data: {
          id: '123',
          amount: 30.00,
          category: 'Food & Dining',
          is_impulse: false,
          created_at: new Date().toISOString()
        }
      }
      
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      })
      
      render(<TransactionForm />)
      
      const amountInput = screen.getByLabelText(/amount/i)
      const submitButton = screen.getByRole('button', { name: /add transaction/i })
      
      // Submit without note
      fireEvent.change(amountInput, { target: { value: '30.00' } })
      fireEvent.click(submitButton)
      
      // Should call API without note field
      await waitFor(() => {
        const callArgs = (fetch as any).mock.calls[0]
        expect(callArgs[0]).toBe('/api/transactions')
        expect(callArgs[1].method).toBe('POST')
        expect(callArgs[1].headers['Content-Type']).toBe('application/json')
        
        const body = JSON.parse(callArgs[1].body)
        expect(body.amount).toBe(30.00)
        expect(body.category).toBe('Food & Dining')
        expect(body.note).toBeUndefined()
      })
    })
  })

  describe('Loading State', () => {
    it('should show loading state during submission', async () => {
      // Create a promise that we can control
      let resolvePromise: (value: any) => void
      const fetchPromise = new Promise((resolve) => {
        resolvePromise = resolve
      })
      
      ;(fetch as any).mockReturnValueOnce(fetchPromise)
      
      render(<TransactionForm />)
      
      const amountInput = screen.getByLabelText(/amount/i)
      const submitButton = screen.getByRole('button', { name: /add transaction/i })
      
      // Fill and submit
      fireEvent.change(amountInput, { target: { value: '50.00' } })
      fireEvent.click(submitButton)
      
      // Should show loading state
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /saving/i })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled()
      })
      
      // Resolve the promise
      resolvePromise!({
        ok: true,
        json: async () => ({ data: { id: '123', amount: 50.00 } })
      })
    })

    it('should disable form fields during submission', async () => {
      let resolvePromise: (value: any) => void
      const fetchPromise = new Promise((resolve) => {
        resolvePromise = resolve
      })
      
      ;(fetch as any).mockReturnValueOnce(fetchPromise)
      
      render(<TransactionForm />)
      
      const amountInput = screen.getByLabelText(/amount/i)
      const categorySelect = screen.getByLabelText(/category/i)
      const noteInput = screen.getByLabelText(/note/i)
      const submitButton = screen.getByRole('button', { name: /add transaction/i })
      
      // Fill and submit
      fireEvent.change(amountInput, { target: { value: '50.00' } })
      fireEvent.click(submitButton)
      
      // All fields should be disabled
      await waitFor(() => {
        expect(amountInput).toBeDisabled()
        expect(categorySelect).toBeDisabled()
        expect(noteInput).toBeDisabled()
        expect(submitButton).toBeDisabled()
      })
      
      // Resolve the promise
      resolvePromise!({
        ok: true,
        json: async () => ({ data: { id: '123', amount: 50.00 } })
      })
    })
  })

  describe('Error Handling', () => {
    it('should display error message when API call fails', async () => {
      ;(fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Failed to save transaction' })
      })
      
      render(<TransactionForm />)
      
      const amountInput = screen.getByLabelText(/amount/i)
      const submitButton = screen.getByRole('button', { name: /add transaction/i })
      
      // Fill and submit
      fireEvent.change(amountInput, { target: { value: '50.00' } })
      fireEvent.click(submitButton)
      
      // Should display error
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/failed to save transaction/i)
      })
    })

    it('should display generic error message when API throws', async () => {
      ;(fetch as any).mockRejectedValueOnce(new Error('Network error'))
      
      render(<TransactionForm />)
      
      const amountInput = screen.getByLabelText(/amount/i)
      const submitButton = screen.getByRole('button', { name: /add transaction/i })
      
      // Fill and submit
      fireEvent.change(amountInput, { target: { value: '50.00' } })
      fireEvent.click(submitButton)
      
      // Should display error
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/network error/i)
      })
    })

    it('should clear previous error on new submission', async () => {
      // First submission fails
      ;(fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'First error' })
      })
      
      render(<TransactionForm />)
      
      const amountInput = screen.getByLabelText(/amount/i)
      const submitButton = screen.getByRole('button', { name: /add transaction/i })
      
      // First submission
      fireEvent.change(amountInput, { target: { value: '50.00' } })
      fireEvent.click(submitButton)
      
      // Wait for error
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/first error/i)
      })
      
      // Second submission succeeds
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: { id: '123', amount: 50.00 } })
      })
      
      fireEvent.change(amountInput, { target: { value: '50.00' } })
      fireEvent.click(submitButton)
      
      // Error should be cleared
      await waitFor(() => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })
    })
  })
})
