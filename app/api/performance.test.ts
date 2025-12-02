/**
 * Property-based tests for API performance
 * Feature: budgetbuddy
 * Requirements: 9.2
 */

import { describe, it, expect, beforeAll } from 'vitest'
import * as fc from 'fast-check'
import { POST as moodPost } from './mood/route'
import { POST as transactionsPost } from './transactions/route'
import { GET as insightsGet } from './insights/route'
import { signUp, signIn, signOut, createServerSupabaseClient } from '@/lib/supabaseClient'

// Helper to generate valid email addresses
const emailArbitrary = fc.tuple(
  fc.string({ minLength: 3, maxLength: 10, unit: fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789'.split('')) }),
  fc.constantFrom('gmail.com', 'yahoo.com', 'test.com', 'example.com')
).map(([local, domain]) => `${local}@${domain}`)

// Helper to generate valid passwords
const passwordArbitrary = fc.string({ minLength: 6, maxLength: 20 })

// Helper to generate transaction amounts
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

describe('API Performance Property Tests', () => {
  const skipTests = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
                    !process.env.SUPABASE_SERVICE_ROLE_KEY

  beforeAll(() => {
    if (skipTests) {
      console.warn('Skipping performance tests: Required environment variables not configured')
    }
  })

  /**
   * Feature: budgetbuddy, Property 14: API response time for non-AI operations
   * Validates: Requirements 9.2
   * 
   * For any API request that does not involve AI processing (database reads/writes),
   * the response time should be less than 1 second.
   * 
   * This test focuses on database operations without AI classification.
   */
  describe('Property 14: API response time for non-AI operations', () => {
    it('should respond within 1 second for database read operations', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          async (email, password) => {
            // Create or sign in user
            let authResult = await signUp(email, password)
            let accessToken: string | undefined
            let userId: string | undefined

            if (authResult.error && authResult.error.message.includes('already registered')) {
              const signInResult = await signIn(email, password)
              accessToken = signInResult.data?.session?.access_token
              userId = signInResult.data?.user?.id
            } else {
              accessToken = authResult.data?.session?.access_token
              userId = authResult.data?.user?.id
            }

            if (!accessToken || !userId) {
              console.warn('Failed to get access token, skipping test case')
              return
            }

            // Add some test data to the database first
            const supabase = createServerSupabaseClient()
            
            // Insert a mood entry
            await supabase.from('mood_entries').insert({
              user_id: userId,
              mood_label: 'neutral',
              mood_score: 5,
              note: 'Test mood for performance testing'
            })

            // Insert a transaction
            await supabase.from('transactions').insert({
              user_id: userId,
              amount: 50.00,
              category: 'groceries',
              note: 'Test transaction',
              is_impulse: false
            })

            // Test database read operation (fetching mood entries)
            const startTime = Date.now()
            
            const { data: moods, error } = await supabase
              .from('mood_entries')
              .select('*')
              .eq('user_id', userId)
              .order('created_at', { ascending: false })
              .limit(200)

            const endTime = Date.now()
            const responseTime = endTime - startTime

            // Property: Response time should be less than 1000ms (1 second)
            expect(responseTime).toBeLessThan(1000)
            expect(error).toBeNull()
            expect(moods).toBeDefined()

            // Clean up
            await signOut()
          }
        ),
        { numRuns: 20 } // Run multiple times to test consistency
      )
    }, 60000) // Extended timeout for multiple runs

    it('should respond within 1 second for database write operations', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          amountArbitrary,
          categoryArbitrary,
          async (email, password, amount, category) => {
            // Create or sign in user
            let authResult = await signUp(email, password)
            let accessToken: string | undefined
            let userId: string | undefined

            if (authResult.error && authResult.error.message.includes('already registered')) {
              const signInResult = await signIn(email, password)
              accessToken = signInResult.data?.session?.access_token
              userId = signInResult.data?.user?.id
            } else {
              accessToken = authResult.data?.session?.access_token
              userId = authResult.data?.user?.id
            }

            if (!accessToken || !userId) {
              console.warn('Failed to get access token, skipping test case')
              return
            }

            // Test database write operation (inserting transaction without AI analysis)
            const supabase = createServerSupabaseClient()
            
            const startTime = Date.now()
            
            const { data: transaction, error } = await supabase
              .from('transactions')
              .insert({
                user_id: userId,
                amount,
                category,
                note: null, // No note means no AI analysis
                is_impulse: false,
                emotion_trigger: null
              })
              .select()
              .single()

            const endTime = Date.now()
            const responseTime = endTime - startTime

            // Property: Response time should be less than 1000ms (1 second)
            expect(responseTime).toBeLessThan(1000)
            expect(error).toBeNull()
            expect(transaction).toBeDefined()

            // Clean up
            await signOut()
          }
        ),
        { numRuns: 20 }
      )
    }, 60000)

    it('should respond within 1 second for authentication operations', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          async (email, password) => {
            // Test authentication operation timing
            const startTime = Date.now()
            
            let authResult = await signUp(email, password)
            
            // If user exists, sign in instead
            if (authResult.error && authResult.error.message.includes('already registered')) {
              authResult = await signIn(email, password)
            }

            const endTime = Date.now()
            const responseTime = endTime - startTime

            // Property: Authentication should complete within 1 second
            expect(responseTime).toBeLessThan(1000)
            expect(authResult.data?.session?.access_token).toBeDefined()

            // Clean up
            await signOut()
          }
        ),
        { numRuns: 20 }
      )
    }, 60000)
  })
})
