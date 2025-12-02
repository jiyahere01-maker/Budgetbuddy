/**
 * Unit tests for InsightsPanel component
 * Requirements: 4.1, 6.4
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import InsightsPanel from './InsightsPanel'

// Mock fetch globally
global.fetch = vi.fn()

describe('InsightsPanel Component', () => {
  beforeEach(() => {
    // Reset fetch mock before each test
    vi.clearAllMocks()
  })

  describe('Component Rendering', () => {
    it('should render correctly with generate button', () => {
      render(<InsightsPanel />)

      // Check for generate button
      expect(screen.getByRole('button', { name: /generate insight/i })).toBeInTheDocument()
    })

    it('should not display insight data initially', () => {
      render(<InsightsPanel />)

      // Should not show any insight content
      expect(screen.queryByText(/summary:/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/nudge:/i)).not.toBeInTheDocument()
    })
  })

  describe('Insight Generation Trigger', () => {
    it('should call API when generate button is clicked', async () => {
      const mockInsight = {
        data: {
          id: '123',
          user_id: 'user-123',
          insight_json: {
            title: 'Test Insight',
            summary: 'Test summary',
            nudge: 'Test nudge',
            changes: []
          },
          created_at: new Date().toISOString()
        }
      }

      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockInsight
      })

      render(<InsightsPanel />)

      const generateButton = screen.getByRole('button', { name: /generate insight/i })
      fireEvent.click(generateButton)

      // Should call API
      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/insights', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          }
        })
      })
    })

    it('should show loading state during generation', async () => {
      // Create a promise that we can control
      let resolvePromise: (value: any) => void
      const fetchPromise = new Promise((resolve) => {
        resolvePromise = resolve
      })

      ;(fetch as any).mockReturnValueOnce(fetchPromise)

      render(<InsightsPanel />)

      const generateButton = screen.getByRole('button', { name: /generate insight/i })
      fireEvent.click(generateButton)

      // Should show loading state
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /generating insight/i })).toBeInTheDocument()
        expect(screen.getByRole('button', { name: /generating insight/i })).toBeDisabled()
      })

      // Resolve the promise
      resolvePromise!({
        ok: true,
        json: async () => ({
          data: {
            id: '123',
            insight_json: {
              title: 'Test',
              summary: 'Test',
              nudge: 'Test',
              changes: []
            }
          }
        })
      })
    })

    it('should call onGenerated callback after successful generation', async () => {
      const mockInsight = {
        data: {
          id: '123',
          insight_json: {
            title: 'Test Insight',
            summary: 'Test summary',
            nudge: 'Test nudge',
            changes: []
          },
          created_at: new Date().toISOString()
        }
      }

      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockInsight
      })

      const onGenerated = vi.fn()
      render(<InsightsPanel onGenerated={onGenerated} />)

      const generateButton = screen.getByRole('button', { name: /generate insight/i })
      fireEvent.click(generateButton)

      // Callback should be called
      await waitFor(() => {
        expect(onGenerated).toHaveBeenCalledTimes(1)
      })
    })
  })

  describe('Insight Data Display', () => {
    it('should display insight title after generation', async () => {
      const mockInsight = {
        data: {
          id: '123',
          insight_json: {
            title: 'Spending Pattern Alert',
            summary: 'You tend to overspend when stressed',
            nudge: 'Try meditation before shopping',
            changes: []
          },
          created_at: new Date().toISOString()
        }
      }

      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockInsight
      })

      render(<InsightsPanel />)

      const generateButton = screen.getByRole('button', { name: /generate insight/i })
      fireEvent.click(generateButton)

      // Should display title
      await waitFor(() => {
        expect(screen.getByText('Spending Pattern Alert')).toBeInTheDocument()
      })
    })

    it('should display insight summary', async () => {
      const mockInsight = {
        data: {
          id: '123',
          insight_json: {
            title: 'Test Insight',
            summary: 'Your emotional spending is highest on weekends',
            nudge: 'Plan activities in advance',
            changes: []
          },
          created_at: new Date().toISOString()
        }
      }

      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockInsight
      })

      render(<InsightsPanel />)

      const generateButton = screen.getByRole('button', { name: /generate insight/i })
      fireEvent.click(generateButton)

      // Should display summary
      await waitFor(() => {
        expect(screen.getByText(/your emotional spending is highest on weekends/i)).toBeInTheDocument()
      })
    })

    it('should display insight nudge', async () => {
      const mockInsight = {
        data: {
          id: '123',
          insight_json: {
            title: 'Test Insight',
            summary: 'Test summary',
            nudge: 'Consider a 24-hour waiting period before purchases',
            changes: []
          },
          created_at: new Date().toISOString()
        }
      }

      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockInsight
      })

      render(<InsightsPanel />)

      const generateButton = screen.getByRole('button', { name: /generate insight/i })
      fireEvent.click(generateButton)

      // Should display nudge
      await waitFor(() => {
        expect(screen.getByText(/consider a 24-hour waiting period before purchases/i)).toBeInTheDocument()
      })
    })

    it('should display budget changes when present', async () => {
      const mockInsight = {
        data: {
          id: '123',
          insight_json: {
            title: 'Budget Recommendations',
            summary: 'Adjust your spending limits',
            nudge: 'Follow these recommendations',
            changes: [
              { category: 'Shopping', changePercent: -15 },
              { category: 'Entertainment', changePercent: -10 },
              { category: 'Food & Dining', changePercent: 5 }
            ]
          },
          created_at: new Date().toISOString()
        }
      }

      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockInsight
      })

      render(<InsightsPanel />)

      const generateButton = screen.getByRole('button', { name: /generate insight/i })
      fireEvent.click(generateButton)

      // Should display budget changes section
      await waitFor(() => {
        expect(screen.getByText(/recommended budget changes:/i)).toBeInTheDocument()
      })

      // Should display all categories
      await waitFor(() => {
        expect(screen.getByText('Shopping')).toBeInTheDocument()
        expect(screen.getByText('Entertainment')).toBeInTheDocument()
        expect(screen.getByText('Food & Dining')).toBeInTheDocument()
      })

      // Should display percentages
      await waitFor(() => {
        expect(screen.getByText('-15%')).toBeInTheDocument()
        expect(screen.getByText('-10%')).toBeInTheDocument()
        expect(screen.getByText('+5%')).toBeInTheDocument()
      })
    })

    it('should not display budget changes section when empty', async () => {
      const mockInsight = {
        data: {
          id: '123',
          insight_json: {
            title: 'Test Insight',
            summary: 'Test summary',
            nudge: 'Test nudge',
            changes: []
          },
          created_at: new Date().toISOString()
        }
      }

      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockInsight
      })

      render(<InsightsPanel />)

      const generateButton = screen.getByRole('button', { name: /generate insight/i })
      fireEvent.click(generateButton)

      // Should not display budget changes section
      await waitFor(() => {
        expect(screen.queryByText(/recommended budget changes:/i)).not.toBeInTheDocument()
      })
    })

    it('should display timestamp when present', async () => {
      const timestamp = '2024-01-15T10:30:00Z'
      const mockInsight = {
        data: {
          id: '123',
          insight_json: {
            title: 'Test Insight',
            summary: 'Test summary',
            nudge: 'Test nudge',
            changes: []
          },
          created_at: timestamp
        }
      }

      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockInsight
      })

      render(<InsightsPanel />)

      const generateButton = screen.getByRole('button', { name: /generate insight/i })
      fireEvent.click(generateButton)

      // Should display generated timestamp
      await waitFor(() => {
        expect(screen.getByText(/generated:/i)).toBeInTheDocument()
      })
    })
  })

  describe('Error Handling', () => {
    it('should display error message when API call fails', async () => {
      ;(fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Failed to generate insight' })
      })

      render(<InsightsPanel />)

      const generateButton = screen.getByRole('button', { name: /generate insight/i })
      fireEvent.click(generateButton)

      // Should display error
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/failed to generate insight/i)
      })
    })

    it('should display generic error message when API throws', async () => {
      ;(fetch as any).mockRejectedValueOnce(new Error('Network error'))

      render(<InsightsPanel />)

      const generateButton = screen.getByRole('button', { name: /generate insight/i })
      fireEvent.click(generateButton)

      // Should display error
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/network error/i)
      })
    })

    it('should clear previous error on new generation attempt', async () => {
      // First attempt fails
      ;(fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'First error' })
      })

      render(<InsightsPanel />)

      const generateButton = screen.getByRole('button', { name: /generate insight/i })
      fireEvent.click(generateButton)

      // Wait for error
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/first error/i)
      })

      // Second attempt succeeds
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          data: {
            id: '123',
            insight_json: {
              title: 'Success',
              summary: 'Success',
              nudge: 'Success',
              changes: []
            }
          }
        })
      })

      fireEvent.click(generateButton)

      // Error should be cleared
      await waitFor(() => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })
    })

    it('should handle authentication errors', async () => {
      ;(fetch as any).mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ error: 'Authentication required' })
      })

      render(<InsightsPanel />)

      const generateButton = screen.getByRole('button', { name: /generate insight/i })
      fireEvent.click(generateButton)

      // Should display authentication error
      await waitFor(() => {
        expect(screen.getByRole('alert')).toHaveTextContent(/authentication required/i)
      })
    })
  })

  describe('Multiple Generations', () => {
    it('should replace previous insight with new one', async () => {
      const firstInsight = {
        data: {
          id: '123',
          insight_json: {
            title: 'First Insight',
            summary: 'First summary',
            nudge: 'First nudge',
            changes: []
          },
          created_at: new Date().toISOString()
        }
      }

      const secondInsight = {
        data: {
          id: '456',
          insight_json: {
            title: 'Second Insight',
            summary: 'Second summary',
            nudge: 'Second nudge',
            changes: []
          },
          created_at: new Date().toISOString()
        }
      }

      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => firstInsight
      })

      render(<InsightsPanel />)

      const generateButton = screen.getByRole('button', { name: /generate insight/i })
      
      // First generation
      fireEvent.click(generateButton)

      await waitFor(() => {
        expect(screen.getByText('First Insight')).toBeInTheDocument()
      })

      // Second generation
      ;(fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => secondInsight
      })

      fireEvent.click(generateButton)

      await waitFor(() => {
        expect(screen.getByText('Second Insight')).toBeInTheDocument()
        expect(screen.queryByText('First Insight')).not.toBeInTheDocument()
      })
    })
  })
})
