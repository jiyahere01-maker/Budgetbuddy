/**
 * Unit tests for MoodCard component
 * Requirements: 2.1, 6.1
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import MoodCard from './MoodCard'

// Mock fetch globally
global.fetch = vi.fn()

describe('MoodCard Component', () => {
  beforeEach(() => {
    // Reset fetch mock before each test
    vi.clearAllMocks()
  })

  describe('Component Rendering', () => {
    it('should render correctly with all form elements', () => {
      render(<MoodCard />)

      // Check for label
      expect(screen.getByText(/how are you feeling/i)).toBeInTheDocument()
      
      // Check for textarea
      expect(screen.getByLabelText(/how are you feeling/i)).toBeInTheDocument()
      expect(screen.getByPlaceholderText(/describe your current mood/i)).toBeInTheDocument()
      
      // Check for submit button
      expect(screen.getByRole('button', { name: /log mood/i })).toBeInTheDocument()
    })

    it('should have empty textarea initially', () => {
      render(<MoodCard />)
      
      const textarea = screen.getByLabelText(/how are you feeling/i) as HTMLTextAreaElement
      expect(textarea.value).toBe('')
    })

    it('should not show error message initially', () => {
      render(<MoodCard />)
      
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('Form Submission with Valid Input', () => {
    it('should submit form with valid text input', async () => {
      const mockResponse = {
        data: {
          id: '123',
          mood_label: 'happy',
          mood_score: 3,
          note: 'Feeling great today!',
          created_at: new Date().toISOString()
        }
      }
      
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      })
      
      render(<MoodCard />)
      
      const textarea = screen.getByLabelText(/how are you feeling/i)
      const submitButton = screen.getByRole('button', { name: /log mood/i })
      
      // Enter mood text
      fireEvent.change(textarea, { target: { value: 'Feeling great today!' } })
      
      // Submit
      fireEvent.click(submitButton)
      
      // Should call API with correct data
      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/mood', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ text: 'Feeling great today!' }),
          signal: expect.any(AbortSignal)
        })
      })
    })

    it('should trim whitespace from input before submission', async () => {
      const mockResponse = {
        data: {
          id: '123',
          mood_label: 'neutral',
          mood_score: 5,
          note: 'Test mood',
          created_at: new Date().toISOString()
        }
      }
      
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      })
      
      render(<MoodCard />)
      
      const textarea = screen.getByLabelText(/how are you feeling/i)
      const submitButton = screen.getByRole('button', { name: /log mood/i })
      
      // Enter mood text with leading/trailing whitespace
      fireEvent.change(textarea, { target: { value: '  Test mood  ' } })
      fireEvent.click(submitButton)
      
      // Should call API with trimmed text
      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/mood', expect.objectContaining({
          body: JSON.stringify({ text: 'Test mood' })
        }))
      })
    })

    it('should clear input after successful submission', async () => {
      const mockResponse = {
        data: {
          id: '123',
          mood_label: 'happy',
          mood_score: 3,
          note: 'Feeling good',
          created_at: new Date().toISOString()
        }
      }
      
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      })
      
      render(<MoodCard />)
      
      const textarea = screen.getByLabelText(/how are you feeling/i) as HTMLTextAreaElement
      const submitButton = screen.getByRole('button', { name: /log mood/i })
      
      // Fill and submit
      fireEvent.change(textarea, { target: { value: 'Feeling good' } })
      fireEvent.click(submitButton)
      
      // Wait for submission to complete
      await waitFor(() => {
        expect(fetch).toHaveBeenCalled()
      })
      
      // Textarea should be cleared
      await waitFor(() => {
        expect(textarea.value).toBe('')
      })
    })

    it('should call onSaved callback after successful submission', async () => {
      const mockResponse = {
        data: {
          id: '123',
          mood_label: 'motivated',
          mood_score: 2,
          note: 'Ready to work',
          created_at: new Date().toISOString()
        }
      }
      
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      })
      
      const onSaved = vi.fn()
      render(<MoodCard onSaved={onSaved} />)
      
      const textarea = screen.getByLabelText(/how are you feeling/i)
      const submitButton = screen.getByRole('button', { name: /log mood/i })
      
      // Fill and submit
      fireEvent.change(textarea, { target: { value: 'Ready to work' } })
      fireEvent.click(submitButton)
      
      // Callback should be called
      await waitFor(() => {
        expect(onSaved).toHaveBeenCalledTimes(1)
      })
    })

    it('should not call onSaved callback if not provided', async () => {
      const mockResponse = {
        data: {
          id: '123',
          mood_label: 'happy',
          mood_score: 3,
          note: 'Test',
          created_at: new Date().toISOString()
        }
      }
      
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      })
      
      // Should not throw error when onSaved is not provided
      render(<MoodCard />)
      
      const textarea = screen.getByLabelText(/how are you feeling/i)
      const submitButton = screen.getByRole('button', { name: /log mood/i })
      
      fireEvent.change(textarea, { target: { value: 'Test' } })
      fireEvent.click(submitButton)
      
      await waitFor(() => {
        expect(fetch).toHaveBeenCalled()
      })
    })
  })

  describe('Loading State During Submission', () => {
    it('should show loading state during submission', async () => {
      // Create a promise that we can control
      let resolvePromise: (value: any) => void
      const fetchPromise = new Promise((resolve) => {
        resolvePromise = resolve
      })
      
      ;(fetch as any).mockReturnValueOnce(fetchPromise)
      
      render(<MoodCard />)
      
      const textarea = screen.getByLabelText(/how are you feeling/i)
      const submitButton = screen.getByRole('button', { name: /log mood/i })
      
      // Fill and submit
      fireEvent.change(textarea, { target: { value: 'Test mood' } })
      fireEvent.click(submitButton)
      
      // Should show loading state
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /saving/i })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled()
      })
      
      // Resolve the promise
      resolvePromise!({
        ok: true,
        json: async () => ({ data: { id: '123', mood_label: 'neutral', mood_score: 5 } })
      })
    })

    it('should disable textarea during submission', async () => {
      let resolvePromise: (value: any) => void
      const fetchPromise = new Promise((resolve) => {
        resolvePromise = resolve
      })
      
      ;(fetch as any).mockReturnValueOnce(fetchPromise)
      
      render(<MoodCard />)
      
      const textarea = screen.getByLabelText(/how are you feeling/i)
      const submitButton = screen.getByRole('button', { name: /log mood/i })
      
      // Fill and submit
      fireEvent.change(textarea, { target: { value: 'Test mood' } })
      fireEvent.click(submitButton)
      
      // Textarea should be disabled
      await waitFor(() => {
        expect(textarea).toBeDisabled()
        expect(submitButton).toBeDisabled()
      })
      
      // Resolve the promise
      resolvePromise!({
        ok: true,
        json: async () => ({ data: { id: '123', mood_label: 'neutral', mood_score: 5 } })
      })
    })

    it('should re-enable form after submission completes', async () => {
      const mockResponse = {
        data: {
          id: '123',
          mood_label: 'happy',
          mood_score: 3,
          note: 'Test',
          created_at: new Date().toISOString()
        }
      }
      
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      })
      
      render(<MoodCard />)
      
      const textarea = screen.getByLabelText(/how are you feeling/i)
      const submitButton = screen.getByRole('button', { name: /log mood/i })
      
      // Fill and submit
      fireEvent.change(textarea, { target: { value: 'Test' } })
      fireEvent.click(submitButton)
      
      // Wait for submission to complete
      await waitFor(() => {
        expect(fetch).toHaveBeenCalled()
      })
      
      // Form should be re-enabled
      await waitFor(() => {
        expect(textarea).not.toBeDisabled()
        expect(submitButton).not.toBeDisabled()
      })
    })
  })

  describe('Validation', () => {
    it('should show error when submitting only whitespace', async () => {
      render(<MoodCard />)
      
      const textarea = screen.getByLabelText(/how are you feeling/i)
      const form = textarea.closest('form')!
      
      // Enter only whitespace
      fireEvent.change(textarea, { target: { value: '   ' } })
      
      // Submit form directly to bypass HTML5 validation
      fireEvent.submit(form)
      
      // Should show validation error
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/please enter your mood/i)
      })
      
      // Should not call API
      expect(fetch).not.toHaveBeenCalled()
    })

    it('should clear validation error when user submits valid input', async () => {
      render(<MoodCard />)
      
      const textarea = screen.getByLabelText(/how are you feeling/i)
      const form = textarea.closest('form')!
      
      // Submit whitespace to trigger error
      fireEvent.change(textarea, { target: { value: '   ' } })
      fireEvent.submit(form)
      
      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeInTheDocument()
      })
      
      // Mock successful submission
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: { id: '123', mood_label: 'happy', mood_score: 3 } })
      })
      
      // Enter text and submit again
      fireEvent.change(textarea, { target: { value: 'Now I feel better' } })
      fireEvent.submit(form)
      
      // Error should be cleared
      await waitFor(() => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })
    })
  })

  describe('Error Handling', () => {
    it('should display error message when API call fails', async () => {
      ;(fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Failed to save mood' })
      })
      
      render(<MoodCard />)
      
      const textarea = screen.getByLabelText(/how are you feeling/i)
      const submitButton = screen.getByRole('button', { name: /log mood/i })
      
      // Fill and submit
      fireEvent.change(textarea, { target: { value: 'Test mood' } })
      fireEvent.click(submitButton)
      
      // Should display error
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/failed to save mood/i)
      })
    })

    it('should display generic error message when API throws', async () => {
      ;(fetch as any).mockRejectedValueOnce(new Error('Network error'))
      
      render(<MoodCard />)
      
      const textarea = screen.getByLabelText(/how are you feeling/i)
      const submitButton = screen.getByRole('button', { name: /log mood/i })
      
      // Fill and submit
      fireEvent.change(textarea, { target: { value: 'Test mood' } })
      fireEvent.click(submitButton)
      
      // Should display error
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/network error/i)
      })
    })

    it('should display timeout error when request times out', async () => {
      // Mock fetch to simulate timeout
      ;(fetch as any).mockImplementationOnce(() => {
        return new Promise((_, reject) => {
          const error = new Error('The operation was aborted')
          error.name = 'AbortError'
          setTimeout(() => reject(error), 100)
        })
      })
      
      render(<MoodCard />)
      
      const textarea = screen.getByLabelText(/how are you feeling/i)
      const submitButton = screen.getByRole('button', { name: /log mood/i })
      
      // Fill and submit
      fireEvent.change(textarea, { target: { value: 'Test mood' } })
      fireEvent.click(submitButton)
      
      // Should display timeout error
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/request timed out/i)
      }, { timeout: 3000 })
    })

    it('should clear previous error on new submission', async () => {
      // First submission fails
      ;(fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'First error' })
      })
      
      render(<MoodCard />)
      
      const textarea = screen.getByLabelText(/how are you feeling/i)
      const submitButton = screen.getByRole('button', { name: /log mood/i })
      
      // First submission
      fireEvent.change(textarea, { target: { value: 'Test mood' } })
      fireEvent.click(submitButton)
      
      // Wait for error
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/first error/i)
      })
      
      // Second submission succeeds
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: { id: '123', mood_label: 'happy', mood_score: 3 } })
      })
      
      fireEvent.change(textarea, { target: { value: 'Better mood' } })
      fireEvent.click(submitButton)
      
      // Error should be cleared
      await waitFor(() => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })
    })

    it('should not clear input when submission fails', async () => {
      ;(fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Server error' })
      })
      
      render(<MoodCard />)
      
      const textarea = screen.getByLabelText(/how are you feeling/i) as HTMLTextAreaElement
      const submitButton = screen.getByRole('button', { name: /log mood/i })
      
      const moodText = 'Feeling anxious'
      
      // Fill and submit
      fireEvent.change(textarea, { target: { value: moodText } })
      fireEvent.click(submitButton)
      
      // Wait for error
      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeInTheDocument()
      })
      
      // Input should still contain the text
      expect(textarea.value).toBe(moodText)
    })
  })
})
