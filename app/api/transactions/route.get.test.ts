/**
 * Property-based tests for GET /api/transactions
 * Feature: transaction-history-module
 */

import { describe, it, expect, beforeAll } from 'vitest'
import * as fc from 'fast-check'
import { GET, POST } from './route'
import { signUp, signIn, signOut, createServerSupabaseClient } from '@/lib/supabaseClient'
import { TransactionListResponse, TransactionApiResponse, Transaction } from '@/types'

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

// Helper to generate transaction notes
const noteArbitrary = fc.oneof(
  fc.constant('Feeling stressed, needed this'),
  fc.constant('Treating myself'),
  fc.constant('Planned purchase'),
  fc.constant(''),
  fc.string({ minLength: 5, maxLength: 100 })
)

const skipTests = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
                  !process.env.SUPABASE_SERVICE_ROLE_KEY ||
                  !process.env.OPENAI_API_KEY

beforeAll(() => {
  if (skipTests) {
    console.warn('Skipping GET /api/transactions tests: Required environment variables not configured')
  }
})

// Helper function to create transactions for a user
async function createTransaction(token: string, amount: number, category: string, note: string): Promise<Transaction> {
  const mockRequest = new Request('http://localhost:3000/api/transactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ amount, category, note })
  })

  const response = await POST(mockRequest as any)
  const result = await response.json() as TransactionApiResponse
  
  if (!result.data) {
    throw new Error('Failed to create transaction')
  }
  
  return result.data
}

describe('GET /api/transactions Property Tests', () => {
  describe('Property 3: User data isolation', () => {
    /**
     * Feature: transaction-history-module, Property 3: User data isolation
     * Validates: Requirements 2.2
     * 
     * For any authenticated user, fetching transactions should return only 
     * transactions belonging to that user, never transactions from other users.
     */
    it('should only return transactions belonging to the authenticated user', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          emailArbitrary,
          passwordArbitrary,
          passwordArbitrary,
          fc.array(fc.tuple(amountArbitrary, categoryArbitrary, noteArbitrary), { minLength: 1, maxLength: 5 }),
          fc.array(fc.tuple(amountArbitrary, categoryArbitrary, noteArbitrary), { minLength: 1, maxLength: 5 }),
          async (email1, email2, password1, password2, user1Transactions, user2Transactions) => {
            // Ensure different users
            if (email1 === email2) return

            // Create two users
            let authResult1 = await signUp(email1, password1)
            let token1: string | undefined

            if (authResult1.error && authResult1.error.message.includes('already registered')) {
              const signInResult = await signIn(email1, password1)
              token1 = signInResult.data?.session?.access_token
            } else {
              token1 = authResult1.data?.session?.access_token
            }

            if (!token1) {
              console.warn('Failed to get token for user 1')
              return
            }

            let authResult2 = await signUp(email2, password2)
            let token2: string | undefined

            if (authResult2.error && authResult2.error.message.includes('already registered')) {
              const signInResult = await signIn(email2, password2)
              token2 = signInResult.data?.session?.access_token
            } else {
              token2 = authResult2.data?.session?.access_token
            }

            if (!token2) {
              console.warn('Failed to get token for user 2')
              await signOut()
              return
            }

            // Create transactions for user 1
            const user1TransactionIds: string[] = []
            for (const [amount, category, note] of user1Transactions) {
              const transaction = await createTransaction(token1, amount, category, note)
              user1TransactionIds.push(transaction.id!)
            }

            // Create transactions for user 2
            const user2TransactionIds: string[] = []
            for (const [amount, category, note] of user2Transactions) {
              const transaction = await createTransaction(token2, amount, category, note)
              user2TransactionIds.push(transaction.id!)
            }

            // Fetch transactions for user 1
            const getRequest1 = new Request('http://localhost:3000/api/transactions', {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${token1}`
              }
            })

            const response1 = await GET(getRequest1 as any)
            const result1 = await response1.json() as TransactionListResponse

            expect(response1.status).toBe(200)
            expect(result1.data).toBeDefined()
            
            // Verify user 1 only sees their own transactions
            const fetchedIds1 = result1.data!.transactions.map(t => t.id)
            for (const id of user1TransactionIds) {
              expect(fetchedIds1).toContain(id)
            }
            for (const id of user2TransactionIds) {
              expect(fetchedIds1).not.toContain(id)
            }

            // Fetch transactions for user 2
            const getRequest2 = new Request('http://localhost:3000/api/transactions', {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${token2}`
              }
            })

            const response2 = await GET(getRequest2 as any)
            const result2 = await response2.json() as TransactionListResponse

            expect(response2.status).toBe(200)
            expect(result2.data).toBeDefined()
            
            // Verify user 2 only sees their own transactions
            const fetchedIds2 = result2.data!.transactions.map(t => t.id)
            for (const id of user2TransactionIds) {
              expect(fetchedIds2).toContain(id)
            }
            for (const id of user1TransactionIds) {
              expect(fetchedIds2).not.toContain(id)
            }

            // Clean up
            await signOut()
          }
        ),
        { numRuns: 5 } // Reduced runs to avoid rate limiting
      )
    }, 180000) // Extended timeout
  })
})
