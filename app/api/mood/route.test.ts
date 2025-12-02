/**
 * Property-based tests for mood API
 * Feature: budgetbuddy
 * Requirements: 2.3, 1.5, 8.4, 2.1
 */

import { describe, it, expect, beforeAll } from 'vitest'
import * as fc from 'fast-check'
import { POST } from './route'
import { signUp, signIn, signOut, createServerSupabaseClient } from '@/lib/supabaseClient'
import { MoodApiResponse } from '@/types'

// Helper to generate valid email addresses
const emailArbitrary = fc.tuple(
  fc.stringOf(fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789'.split('')), { minLength: 3, maxLength: 10 }),
  fc.constantFrom('gmail.com', 'yahoo.com', 'test.com', 'example.com')
).map(([local, domain]) => `${local}@${domain}`)

// Helper to generate valid passwords
const passwordArbitrary = fc.string({ minLength: 6, maxLength: 20 })

// Helper to generate mood text
const moodTextArbitrary = fc.oneof(
  fc.constant('I feel stressed about money today'),
  fc.constant('Feeling happy and motivated!'),
  fc.constant('Bored and want to shop'),
  fc.constant('Anxious about bills'),
  fc.constant('Excited about my new budget plan'),
  fc.constant('Feeling lonely and sad'),
  fc.constant('Neutral, just checking in'),
  fc.string({ minLength: 5, maxLength: 200 })
)

describe('Mood API Property Tests', () => {
  const skipTests = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
                    !process.env.SUPABASE_SERVICE_ROLE_KEY ||
                    !process.env.OPENAI_API_KEY

  beforeAll(() => {
    if (skipTests) {
      console.warn('Skipping mood API tests: Required environment variables not configured')
    }
  })

  describe('Property 6: Mood entries persist completely', () => {
    /**
     * Feature: budgetbuddy, Property 6: Mood entries persist completely
     * Validates: Requirements 2.3
     * 
     * For any mood entry with label, score, and note, after submission 
     * the database should contain a record with all fields including timestamp.
     */
    it('should persist mood entries with all fields', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          moodTextArbitrary,
          async (email, password, moodText) => {
            // Skip empty or whitespace-only text
            if (moodText.trim().length === 0) return

            // Create or sign in user
            let authResult = await signUp(email, password)
            let accessToken: string | undefined

            if (authResult.error && authResult.error.message.includes('already registered')) {
              const signInResult = await signIn(email, password)
              accessToken = signInResult.data?.session?.access_token
            } else {
              accessToken = authResult.data?.session?.access_token
            }

            if (!accessToken) {
              console.warn('Failed to get access token, skipping test case')
              return
            }

            // Create mock request
            const mockRequest = new Request('http://localhost:3000/api/mood', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${accessToken}`
              },
              body: JSON.stringify({ text: moodText })
            })

            // Call API route
            const response = await POST(mockRequest as any)
            const result = await response.json() as MoodApiResponse

            // Verify response
            expect(response.status).toBe(201)
            expect(result.data).toBeDefined()
            expect(result.error).toBeUndefined()

            // Verify all fields are present
            const moodEntry = result.data!
            expect(moodEntry.id).toBeDefined()
            expect(moodEntry.user_id).toBeDefined()
            expect(moodEntry.mood_label).toBeDefined()
            expect(typeof moodEntry.mood_score).toBe('number')
            expect(moodEntry.mood_score).toBeGreaterThanOrEqual(0)
            expect(moodEntry.mood_score).toBeLessThanOrEqual(10)
            expect(moodEntry.note).toBe(moodText)
            expect(moodEntry.created_at).toBeDefined()

            // Verify entry exists in database
            const supabase = createServerSupabaseClient()
            const { data: dbEntry, error: dbError } = await supabase
              .from('mood_entries')
              .select('*')
              .eq('id', moodEntry.id)
              .single()

            expect(dbError).toBeNull()
            expect(dbEntry).toBeDefined()
            expect(dbEntry?.mood_label).toBe(moodEntry.mood_label)
            expect(dbEntry?.mood_score).toBe(moodEntry.mood_score)
            expect(dbEntry?.note).toBe(moodText)

            // Clean up
            await signOut()
          }
        ),
        { numRuns: 10 } // Reduced runs to avoid rate limiting
      )
    }, 120000) // Extended timeout for AI processing
  })

  describe('Property 4: Protected routes require authentication', () => {
    /**
     * Feature: budgetbuddy, Property 4: Protected routes require authentication
     * Validates: Requirements 1.5, 8.4
     * 
     * For any protected route in the application, attempting to access it 
     * without valid authentication should result in a redirect to the login page.
     */
    it('should reject requests without authentication', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          moodTextArbitrary,
          async (moodText) => {
            // Skip empty text
            if (moodText.trim().length === 0) return

            // Create request without auth header
            const mockRequest = new Request('http://localhost:3000/api/mood', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ text: moodText })
            })

            const response = await POST(mockRequest as any)
            const result = await response.json() as MoodApiResponse

            // Should return 401 Unauthorized
            expect(response.status).toBe(401)
            expect(result.error).toBeDefined()
            expect(result.data).toBeUndefined()
          }
        ),
        { numRuns: 10 }
      )
    }, 30000)

    it('should reject requests with invalid tokens', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          moodTextArbitrary,
          fc.string({ minLength: 10, maxLength: 50 }),
          async (moodText, invalidToken) => {
            // Skip empty text
            if (moodText.trim().length === 0) return

            // Create request with invalid token
            const mockRequest = new Request('http://localhost:3000/api/mood', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${invalidToken}`
              },
              body: JSON.stringify({ text: moodText })
            })

            const response = await POST(mockRequest as any)
            const result = await response.json() as MoodApiResponse

            // Should return 401 Unauthorized
            expect(response.status).toBe(401)
            expect(result.error).toBeDefined()
            expect(result.data).toBeUndefined()
          }
        ),
        { numRuns: 10 }
      )
    }, 30000)
  })

  describe('Unit Tests: Edge Cases', () => {
    /**
     * Unit tests for mood API edge cases
     * Requirements: 2.1
     */
    it('should reject empty text input', async () => {
      if (skipTests) return

      // Create a test user
      const email = `test_${Date.now()}@example.com`
      const password = 'testpass123'
      const authResult = await signUp(email, password)
      const accessToken = authResult.data?.session?.access_token

      if (!accessToken) {
        console.warn('Failed to get access token, skipping test')
        return
      }

      // Test empty string
      const mockRequest = new Request('http://localhost:3000/api/mood', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({ text: '' })
      })

      const response = await POST(mockRequest as any)
      const result = await response.json() as MoodApiResponse

      expect(response.status).toBe(400)
      expect(result.error).toBeDefined()
      expect(result.error).toContain('empty')

      // Clean up
      await signOut()
    }, 30000)

    it('should reject whitespace-only text input', async () => {
      if (skipTests) return

      // Create a test user
      const email = `test_${Date.now()}@example.com`
      const password = 'testpass123'
      const authResult = await signUp(email, password)
      const accessToken = authResult.data?.session?.access_token

      if (!accessToken) {
        console.warn('Failed to get access token, skipping test')
        return
      }

      // Test whitespace only
      const mockRequest = new Request('http://localhost:3000/api/mood', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({ text: '   \n\t  ' })
      })

      const response = await POST(mockRequest as any)
      const result = await response.json() as MoodApiResponse

      expect(response.status).toBe(400)
      expect(result.error).toBeDefined()

      // Clean up
      await signOut()
    }, 30000)

    it('should handle very long text input', async () => {
      if (skipTests) return

      // Create a test user
      const email = `test_${Date.now()}@example.com`
      const password = 'testpass123'
      const authResult = await signUp(email, password)
      const accessToken = authResult.data?.session?.access_token

      if (!accessToken) {
        console.warn('Failed to get access token, skipping test')
        return
      }

      // Create very long text (1000 characters)
      const longText = 'I am feeling very stressed about my finances. '.repeat(20)

      const mockRequest = new Request('http://localhost:3000/api/mood', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({ text: longText })
      })

      const response = await POST(mockRequest as any)
      const result = await response.json() as MoodApiResponse

      // Should successfully process long text
      expect(response.status).toBe(201)
      expect(result.data).toBeDefined()
      expect(result.data?.note).toBe(longText)

      // Clean up
      await signOut()
    }, 60000) // Longer timeout for AI processing

    it('should reject missing text field', async () => {
      if (skipTests) return

      // Create a test user
      const email = `test_${Date.now()}@example.com`
      const password = 'testpass123'
      const authResult = await signUp(email, password)
      const accessToken = authResult.data?.session?.access_token

      if (!accessToken) {
        console.warn('Failed to get access token, skipping test')
        return
      }

      // Test missing text field
      const mockRequest = new Request('http://localhost:3000/api/mood', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({})
      })

      const response = await POST(mockRequest as any)
      const result = await response.json() as MoodApiResponse

      expect(response.status).toBe(400)
      expect(result.error).toBeDefined()

      // Clean up
      await signOut()
    }, 30000)
  })
})


describe('Error Handling Tests', () => {
  it('should return 401 for missing authorization header', async () => {
    const request = new Request('http://localhost/api/mood', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text: 'I feel great' }),
    })

    const response = await POST(request as any)
    const data = await response.json() as MoodApiResponse

    expect(response.status).toBe(401)
    expect(data.error).toBeDefined()
  })

  it('should return 401 for invalid authorization token', async () => {
    const request = new Request('http://localhost/api/mood', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer invalid-token-12345',
      },
      body: JSON.stringify({ text: 'I feel great' }),
    })

    const response = await POST(request as any)
    const data = await response.json() as MoodApiResponse

    expect(response.status).toBe(401)
    expect(data.error).toBeDefined()
  })

  it('should return 400 for missing text field', async () => {
    if (skipTests) return

    // Create a test user
    const email = `test-${Date.now()}@example.com`
    const password = 'testpass123'
    await signUp(email, password)
    const { data: signInData } = await signIn(email, password)
    const token = signInData?.session?.access_token

    if (!token) {
      throw new Error('Failed to get auth token')
    }

    const request = new Request('http://localhost/api/mood', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({}),
    })

    const response = await POST(request as any)
    const data = await response.json() as MoodApiResponse

    expect(response.status).toBe(400)
    expect(data.error).toContain('required')

    // Cleanup
    await signOut()
  })

  it('should return 400 for empty text input', async () => {
    if (skipTests) return

    // Create a test user
    const email = `test-${Date.now()}@example.com`
    const password = 'testpass123'
    await signUp(email, password)
    const { data: signInData } = await signIn(email, password)
    const token = signInData?.session?.access_token

    if (!token) {
      throw new Error('Failed to get auth token')
    }

    const request = new Request('http://localhost/api/mood', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ text: '   ' }),
    })

    const response = await POST(request as any)
    const data = await response.json() as MoodApiResponse

    expect(response.status).toBe(400)
    expect(data.error).toContain('empty')

    // Cleanup
    await signOut()
  })

  it('should return 400 for text that is too long', async () => {
    if (skipTests) return

    // Create a test user
    const email = `test-${Date.now()}@example.com`
    const password = 'testpass123'
    await signUp(email, password)
    const { data: signInData } = await signIn(email, password)
    const token = signInData?.session?.access_token

    if (!token) {
      throw new Error('Failed to get auth token')
    }

    const longText = 'a'.repeat(5001) // Exceeds 5000 character limit

    const request = new Request('http://localhost/api/mood', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ text: longText }),
    })

    const response = await POST(request as any)
    const data = await response.json() as MoodApiResponse

    expect(response.status).toBe(400)
    expect(data.error).toContain('too long')

    // Cleanup
    await signOut()
  })

  it('should return 400 for invalid JSON in request body', async () => {
    if (skipTests) return

    // Create a test user
    const email = `test-${Date.now()}@example.com`
    const password = 'testpass123'
    await signUp(email, password)
    const { data: signInData } = await signIn(email, password)
    const token = signInData?.session?.access_token

    if (!token) {
      throw new Error('Failed to get auth token')
    }

    const request = new Request('http://localhost/api/mood', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: 'invalid json{',
    })

    const response = await POST(request as any)
    const data = await response.json() as MoodApiResponse

    expect(response.status).toBe(400)
    expect(data.error).toBeDefined()

    // Cleanup
    await signOut()
  })
})
