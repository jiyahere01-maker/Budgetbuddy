/**
 * Integration tests for authentication flow
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import AuthPage from './page'
import * as supabaseClient from '@/lib/supabaseClient'

// Mock Next.js router
const mockPush = vi.fn()
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}))

describe('AuthPage Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Sign Up Flow', () => {
    it('should render sign up form by default when toggled', () => {
      render(<AuthPage />)
      
      // Initially shows sign in
      expect(screen.getByText('Welcome Back')).toBeInTheDocument()
      
      // Toggle to sign up
      const toggleButton = screen.getByText("Don't have an account? Sign up")
      fireEvent.click(toggleButton)
      
      expect(screen.getByText('Create Account')).toBeInTheDocument()
      expect(screen.getByLabelText('Email')).toBeInTheDocument()
      expect(screen.getByLabelText('Password')).toBeInTheDocument()
      expect(screen.getByLabelText('Confirm Password')).toBeInTheDocument()
    })

    it('should validate password match on sign up', async () => {
      render(<AuthPage />)
      
      // Toggle to sign up
      fireEvent.click(screen.getByText("Don't have an account? Sign up"))
      
      // Fill in form with mismatched passwords
      fireEvent.change(screen.getByLabelText('Email'), {
        target: { value: 'test@example.com' },
      })
      fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: 'password123' },
      })
      fireEvent.change(screen.getByLabelText('Confirm Password'), {
        target: { value: 'password456' },
      })
      
      // Submit form
      fireEvent.click(screen.getByText('Sign Up'))
      
      // Should show error
      await waitFor(() => {
        expect(screen.getByText('Passwords do not match')).toBeInTheDocument()
      })
    })

    it('should successfully sign up with valid credentials', async () => {
      // Mock successful sign up
      vi.spyOn(supabaseClient, 'signUp').mockResolvedValue({
        data: { user: { id: '123', email: 'test@example.com' }, session: {} } as any,
        error: null,
      })
      
      render(<AuthPage />)
      
      // Toggle to sign up
      fireEvent.click(screen.getByText("Don't have an account? Sign up"))
      
      // Fill in form
      fireEvent.change(screen.getByLabelText('Email'), {
        target: { value: 'test@example.com' },
      })
      fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: 'password123' },
      })
      fireEvent.change(screen.getByLabelText('Confirm Password'), {
        target: { value: 'password123' },
      })
      
      // Submit form
      fireEvent.click(screen.getByText('Sign Up'))
      
      // Should show success message
      await waitFor(() => {
        expect(screen.getByText(/Account created successfully/)).toBeInTheDocument()
      })
      
      // Should redirect to dashboard
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/dashboard')
      }, { timeout: 2000 })
    })

    it('should show error for existing user on sign up', async () => {
      // Mock sign up error
      vi.spyOn(supabaseClient, 'signUp').mockResolvedValue({
        data: null,
        error: { message: 'User already registered' } as any,
      })
      
      render(<AuthPage />)
      
      // Toggle to sign up
      fireEvent.click(screen.getByText("Don't have an account? Sign up"))
      
      // Fill in form
      fireEvent.change(screen.getByLabelText('Email'), {
        target: { value: 'existing@example.com' },
      })
      fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: 'password123' },
      })
      fireEvent.change(screen.getByLabelText('Confirm Password'), {
        target: { value: 'password123' },
      })
      
      // Submit form
      fireEvent.click(screen.getByText('Sign Up'))
      
      // Should show error
      await waitFor(() => {
        expect(screen.getByText('User already registered')).toBeInTheDocument()
      })
    })
  })

  describe('Sign In Flow', () => {
    it('should render sign in form by default', () => {
      render(<AuthPage />)
      
      expect(screen.getByText('Welcome Back')).toBeInTheDocument()
      expect(screen.getByLabelText('Email')).toBeInTheDocument()
      expect(screen.getByLabelText('Password')).toBeInTheDocument()
      expect(screen.getByText('Sign In')).toBeInTheDocument()
    })

    it('should validate required fields', async () => {
      render(<AuthPage />)
      
      // Try to submit without filling fields
      const submitButton = screen.getByText('Sign In')
      fireEvent.click(submitButton)
      
      // HTML5 validation should prevent submission
      // The form won't submit due to required attribute
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('should successfully sign in with valid credentials', async () => {
      // Mock successful sign in
      vi.spyOn(supabaseClient, 'signIn').mockResolvedValue({
        data: { user: { id: '123', email: 'test@example.com' }, session: {} } as any,
        error: null,
      })
      
      render(<AuthPage />)
      
      // Fill in form
      fireEvent.change(screen.getByLabelText('Email'), {
        target: { value: 'test@example.com' },
      })
      fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: 'password123' },
      })
      
      // Submit form
      fireEvent.click(screen.getByText('Sign In'))
      
      // Should show success message
      await waitFor(() => {
        expect(screen.getByText(/Logged in successfully/)).toBeInTheDocument()
      })
      
      // Should redirect to dashboard
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/dashboard')
      }, { timeout: 2000 })
    })

    it('should show error for invalid credentials', async () => {
      // Mock sign in error
      vi.spyOn(supabaseClient, 'signIn').mockResolvedValue({
        data: null,
        error: { message: 'Invalid login credentials' } as any,
      })
      
      render(<AuthPage />)
      
      // Fill in form
      fireEvent.change(screen.getByLabelText('Email'), {
        target: { value: 'wrong@example.com' },
      })
      fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: 'wrongpassword' },
      })
      
      // Submit form
      fireEvent.click(screen.getByText('Sign In'))
      
      // Should show error
      await waitFor(() => {
        expect(screen.getByText('Invalid email or password')).toBeInTheDocument()
      })
      
      // Should not redirect
      expect(mockPush).not.toHaveBeenCalled()
    })
  })

  describe('Form Toggle', () => {
    it('should toggle between sign in and sign up', () => {
      render(<AuthPage />)
      
      // Initially sign in
      expect(screen.getByText('Welcome Back')).toBeInTheDocument()
      
      // Toggle to sign up
      fireEvent.click(screen.getByText("Don't have an account? Sign up"))
      expect(screen.getByText('Create Account')).toBeInTheDocument()
      
      // Toggle back to sign in
      fireEvent.click(screen.getByText('Already have an account? Sign in'))
      expect(screen.getByText('Welcome Back')).toBeInTheDocument()
    })

    it('should clear form fields when toggling', () => {
      render(<AuthPage />)
      
      // Fill in sign in form
      const emailInput = screen.getByLabelText('Email') as HTMLInputElement
      const passwordInput = screen.getByLabelText('Password') as HTMLInputElement
      
      fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
      fireEvent.change(passwordInput, { target: { value: 'password123' } })
      
      expect(emailInput.value).toBe('test@example.com')
      expect(passwordInput.value).toBe('password123')
      
      // Toggle to sign up
      fireEvent.click(screen.getByText("Don't have an account? Sign up"))
      
      // Fields should be cleared
      expect(emailInput.value).toBe('')
      expect(passwordInput.value).toBe('')
    })
  })

  describe('Loading States', () => {
    it('should show loading state during sign in', async () => {
      // Mock slow sign in
      vi.spyOn(supabaseClient, 'signIn').mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve({ data: null, error: null }), 100))
      )
      
      render(<AuthPage />)
      
      // Fill in form
      fireEvent.change(screen.getByLabelText('Email'), {
        target: { value: 'test@example.com' },
      })
      fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: 'password123' },
      })
      
      // Submit form
      fireEvent.click(screen.getByText('Sign In'))
      
      // Should show loading state
      await waitFor(() => {
        expect(screen.getByText('Please wait...')).toBeInTheDocument()
      })
    })

    it('should disable form during submission', async () => {
      // Mock slow sign in
      vi.spyOn(supabaseClient, 'signIn').mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve({ data: null, error: null }), 100))
      )
      
      render(<AuthPage />)
      
      // Fill in form
      fireEvent.change(screen.getByLabelText('Email'), {
        target: { value: 'test@example.com' },
      })
      fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: 'password123' },
      })
      
      // Submit form
      const submitButton = screen.getByText('Sign In')
      fireEvent.click(submitButton)
      
      // Button should be disabled
      await waitFor(() => {
        expect(submitButton).toBeDisabled()
      })
    })
  })
})
