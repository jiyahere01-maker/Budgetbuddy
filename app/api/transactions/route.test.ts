/**
 * Property-based tests for transactions API
 * Feature: budgetbuddy
 * Requirements: 3.1, 3.2, 3.3, 3.4
 */

import { describe, it, expect, beforeAll } from 'vitest'
import * as fc from 'fast-check'
import { POST } from './route'
import { signUp, signIn, signOut, createServerSupabaseClient } from '@/lib/supabaseClient'
import { TransactionApiResponse } from '@/types'

// Helper to generate valid email addresses
const emailArbitrary = fc.tuple(
  fc.string({ minLength: 3, maxLength: 10, unit: fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789'.split('')) }),
  fc.constantFrom('gmail.com', 'yahoo.com', 'test.com', 'example.com')
).map(([local, domain]) => `${local}@${domain}`)

// Helper to generate valid passwords
const passwordArbitrary = fc.string({ minLength: 6, maxLength: 20 })

// Helper to generate transaction amounts (positive numbers)
const amountArbitrary = fc.double({ min: 0.01, max: 10000, noNaN: true })

// Helper to generate transaction categories
const categoryArbitrary = fc.constantFrom(
  'groceries',
  'dining',
  'entertainment',
  'shopping',
  'transportation',
  'utilities',
  'healthcare',
  'other'
)

// Helper to generate transaction notes with emotional context
const noteArbitrary = fc.oneof(
  fc.constant('Feeling stressed, needed this'),
  fc.constant('Treating myself because I had a good day'),
  fc.constant('Impulse buy, feeling bored'),
  fc.constant('Planned purchase'),
  fc.constant('Feeling anxious about money but needed this'),
  fc.constant('Excited about this purchase!'),
  fc.constant(''),
  fc.string({ minLength: 5, maxLength: 200 })
)

describe('Transactions API Property Tests', () => {
  const skipTests = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
                    !process.env.SUPABASE_SERVICE_ROLE_KEY ||
                    !process.env.OPENAI_API_KEY

  beforeAll(() => {
    if (skipTests) {
      console.warn('Skipping transactions API tests: Required environment variables not configured')
    }
  })

  describe('Property 7: Transaction persistence with emotional context', () => {
    /**
     * Feature: budgetbuddy, Property 7: Transaction persistence with emotional context
     * Validates: Requirements 3.1, 3.2, 3.3, 3.4
     * 
     * For any transaction with amount, category, and note, after submission 
     * the database should contain the transaction with impulse flag and emotional context.
     */
    it('should persist transactions with all fields including emotional context', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          amountArbitrary,
          categoryArbitrary,
          noteArbitrary,
          async (email, password, amount, category, note) => {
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
            const mockRequest = new Request('http://localhost:3000/api/transactions', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${accessToken}`
              },
              body: JSON.stringify({ amount, category, note })
            })

            // Call API route
            const response = await POST(mockRequest as any)
            const result = await response.json() as TransactionApiResponse

            // Verify response
            expect(response.status).toBe(201)
            expect(result.data).toBeDefined()
            expect(result.error).toBeUndefined()

            // Verify all fields are present
            const transaction = result.data!
            expect(transaction.id).toBeDefined()
            expect(transaction.user_id).toBeDefined()
            expect(transaction.amount).toBe(amount)
            expect(transaction.category).toBe(category)
            
            // Note should match (or be null if empty)
            if (note && note.trim().length > 0) {
              expect(transaction.note).toBe(note)
            } else {
              expect(transaction.note).toBeNull()
            }
            
            // Impulse flag should be defined (boolean)
            expect(typeof transaction.is_impulse).toBe('boolean')
            
            // Emotion trigger should be defined (string or null)
            expect(transaction.emotion_trigger === null || typeof transaction.emotion_trigger === 'string').toBe(true)
            
            expect(transaction.created_at).toBeDefined()

            // Verify entry exists in database
            const supabase = createServerSupabaseClient()
            const { data: dbEntry, error: dbError } = await supabase
              .from('transactions')
              .select('*')
              .eq('id', transaction.id)
              .single()

            expect(dbError).toBeNull()
            expect(dbEntry).toBeDefined()
            expect(dbEntry?.amount).toBe(amount)
            expect(dbEntry?.category).toBe(category)
            expect(typeof dbEntry?.is_impulse).toBe('boolean')

            // Clean up
            await signOut()
          }
        ),
        { numRuns: 10 } // Reduced runs to avoid rate limiting
      )
    }, 120000) // Extended timeout for AI processing
  })

  describe('Unit Tests: Transaction Validation', () => {
    /**
     * Unit tests for transaction validation
     * Requirements: 3.1
     */
    it('should reject negative amounts', async () => {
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

      // Test negative amount
      const mockRequest = new Request('http://localhost:3000/api/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({ 
          amount: -50.00,
          category: 'groceries',
          note: 'Test transaction'
        })
      })

      const response = await POST(mockRequest as any)
      const result = await response.json() as TransactionApiResponse

      expect(response.status).toBe(400)
      expect(result.error).toBeDefined()
      expect(result.error).toContain('positive')

      // Clean up
      await signOut()
    }, 30000)

    it('should reject zero amounts', async () => {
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

      // Test zero amount
      const mockRequest = new Request('http://localhost:3000/api/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({ 
          amount: 0,
          category: 'groceries',
          note: 'Test transaction'
        })
      })

      const response = await POST(mockRequest as any)
      const result = await response.json() as TransactionApiResponse

      expect(response.status).toBe(400)
      expect(result.error).toBeDefined()
      expect(result.error).toContain('positive')

      // Clean up
      await signOut()
    }, 30000)

    it('should reject missing amount field', async () => {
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

      // Test missing amount
      const mockRequest = new Request('http://localhost:3000/api/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({ 
          category: 'groceries',
          note: 'Test transaction'
        })
      })

      const response = await POST(mockRequest as any)
      const result = await response.json() as TransactionApiResponse

      expect(response.status).toBe(400)
      expect(result.error).toBeDefined()
      expect(result.error).toContain('Amount is required')

      // Clean up
      await signOut()
    }, 30000)

    it('should reject missing category field', async () => {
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

      // Test missing category
      const mockRequest = new Request('http://localhost:3000/api/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({ 
          amount: 50.00,
          note: 'Test transaction'
        })
      })

      const response = await POST(mockRequest as any)
      const result = await response.json() as TransactionApiResponse

      expect(response.status).toBe(400)
      expect(result.error).toBeDefined()
      expect(result.error).toContain('Category is required')

      // Clean up
      await signOut()
    }, 30000)

    it('should reject non-numeric amount', async () => {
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

      // Test non-numeric amount
      const mockRequest = new Request('http://localhost:3000/api/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({ 
          amount: 'fifty dollars',
          category: 'groceries',
          note: 'Test transaction'
        })
      })

      const response = await POST(mockRequest as any)
      const result = await response.json() as TransactionApiResponse

      expect(response.status).toBe(400)
      expect(result.error).toBeDefined()
      expect(result.error).toContain('must be a number')

      // Clean up
      await signOut()
    }, 30000)

    it('should accept transaction without note', async () => {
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

      // Test transaction without note
      const mockRequest = new Request('http://localhost:3000/api/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({ 
          amount: 50.00,
          category: 'groceries'
        })
      })

      const response = await POST(mockRequest as any)
      const result = await response.json() as TransactionApiResponse

      expect(response.status).toBe(201)
      expect(result.data).toBeDefined()
      expect(result.data?.amount).toBe(50.00)
      expect(result.data?.category).toBe('groceries')
      expect(result.data?.note).toBeNull()

      // Clean up
      await signOut()
    }, 30000)
  })
})


describe('Error Handling Tests', () => {
  it('should return 401 for missing authorization header', async () => {
    const request = new Request('http://localhost/api/transactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ amount: 50, category: 'Food & Dining' }),
    })

    const response = await POST(request as any)
    const data = await response.json() as TransactionApiResponse

    expect(response.status).toBe(401)
    expect(data.error).toBeDefined()
  })

  it('should return 400 for missing amount', async () => {
    if (skipTests) return

    const email = `test-${Date.now()}@example.com`
    const password = 'testpass123'
    await signUp(email, password)
    const { data: signInData } = await signIn(email, password)
    const token = signInData?.session?.access_token

    if (!token) {
      throw new Error('Failed to get auth token')
    }

    const request = new Request('http://localhost/api/transactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ category: 'Food & Dining' }),
    })

    const response = await POST(request as any)
    const data = await response.json() as TransactionApiResponse

    expect(response.status).toBe(400)
    expect(data.error).toContain('required')

    await signOut()
  })

  it('should return 400 for negative amount', async () => {
    if (skipTests) return

    const email = `test-${Date.now()}@example.com`
    const password = 'testpass123'
    await signUp(email, password)
    const { data: signInData } = await signIn(email, password)
    const token = signInData?.session?.access_token

    if (!token) {
      throw new Error('Failed to get auth token')
    }

    const request = new Request('http://localhost/api/transactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ amount: -50, category: 'Food & Dining' }),
    })

    const response = await POST(request as any)
    const data = await response.json() as TransactionApiResponse

    expect(response.status).toBe(400)
    expect(data.error).toContain('positive')

    await signOut()
  })

  it('should return 400 for amount exceeding maximum', async () => {
    if (skipTests) return

    const email = `test-${Date.now()}@example.com`
    const password = 'testpass123'
    await signUp(email, password)
    const { data: signInData } = await signIn(email, password)
    const token = signInData?.session?.access_token

    if (!token) {
      throw new Error('Failed to get auth token')
    }

    const request = new Request('http://localhost/api/transactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ amount: 2000000, category: 'Food & Dining' }),
    })

    const response = await POST(request as any)
    const data = await response.json() as TransactionApiResponse

    expect(response.status).toBe(400)
    expect(data.error).toContain('maximum')

    await signOut()
  })

  it('should return 400 for missing category', async () => {
    if (skipTests) return

    const email = `test-${Date.now()}@example.com`
    const password = 'testpass123'
    await signUp(email, password)
    const { data: signInData } = await signIn(email, password)
    const token = signInData?.session?.access_token

    if (!token) {
      throw new Error('Failed to get auth token')
    }

    const request = new Request('http://localhost/api/transactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ amount: 50 }),
    })

    const response = await POST(request as any)
    const data = await response.json() as TransactionApiResponse

    expect(response.status).toBe(400)
    expect(data.error).toContain('required')

    await signOut()
  })

  it('should return 400 for non-numeric amount', async () => {
    if (skipTests) return

    const email = `test-${Date.now()}@example.com`
    const password = 'testpass123'
    await signUp(email, password)
    const { data: signInData } = await signIn(email, password)
    const token = signInData?.session?.access_token

    if (!token) {
      throw new Error('Failed to get auth token')
    }

    const request = new Request('http://localhost/api/transactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ amount: 'fifty', category: 'Food & Dining' }),
    })

    const response = await POST(request as any)
    const data = await response.json() as TransactionApiResponse

    expect(response.status).toBe(400)
    expect(data.error).toContain('number')

    await signOut()
  })
})
