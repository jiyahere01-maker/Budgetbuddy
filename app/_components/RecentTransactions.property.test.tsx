/**
 * Property-based tests for RecentTransactions component
 * Feature: transaction-history-module
 */

import { describe, it, expect, beforeAll } from 'vitest'
import * as fc from 'fast-check'
import { signUp, signIn, signOut } from '@/lib/supabaseClient'
import { TransactionApiResponse, Transaction } from '@/types'
import { POST, GET } from '@/app/api/transactions/route'

const emailArbitrary = fc.tuple(
  fc.string({ minLength: 3, maxLength: 10, unit: fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789'.split('')) }),
  fc.constantFrom('gmail.com', 'test.com')
).map(([local, domain]) => `${local}@${domain}`)

const passwordArbitrary = fc.string({ minLength: 6, maxLength: 20 })
const amountArbitrary = fc.double({ min: 0.01, max: 10000, noNaN: true })
const categoryArbitrary = fc.constantFrom('groceries', 'dining', 'entertainment', 'shopping', 'transportation')
const noteArbitrary = fc.string({ minLength: 5, maxLength: 50 })

const skipTests = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
                  !process.env.SUPABASE_SERVICE_ROLE_KEY ||
                  !process.env.OPENAI_API_KEY

beforeAll(() => {
  if (skipTests) {
    console.warn('Skipping RecentTransactions property tests - missing environment variables')
  }
})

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

describe('RecentTransactions Property Tests', () => {
  describe('Property 1: Recent transactions limit', () => {
    /**
     * Feature: transaction-history-module, Property 1: Recent transactions limit
     * Validates: Requirements 1.2, 1.5
     * 
     * For any authenticated user, fetching recent transactions should return at most 
     * 5 transactions, ordered by date descending.
     */
    it('should return at most 5 transactions ordered by date descending', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          fc.integer({ min: 6, max: 20 }), // Create more than 5 transactions
          async (email, password, numTransactions) => {
            // Create user
            let authResult = await signUp(email, password)
            let token: string | undefined

            if (authResult.error && authResult.error.message.includes('already registered')) {
              const signInResult = await signIn(email, password)
              token = signInResult.data?.session?.access_token
            } else {
              token = authResult.data?.session?.access_token
            }

            if (!token) {
              console.warn('Failed to get token')
              return
            }

            // Create multiple transactions
            const createdTransactions: Transaction[] = []
            for (let i = 0; i < numTransactions; i++) {
              const transaction = await createTransaction(
                token, 
                50 + i, 
                'groceries', 
                `Transaction ${i}`
              )
              createdTransactions.push(transaction)
              // Small delay to ensure different timestamps
              await new Promise(resolve => setTimeout(resolve, 10))
            }

            // Fetch recent transactions (limit=5)
            const url = new URL('http://localhost:3000/api/transactions')
            url.searchParams.set('limit', '5')

            const getRequest = new Request(url.toString(), {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${token}`
              }
            })

            const response = await GET(getRequest as any)
            const result = await response.json()

            expect(response.status).toBe(200)
            expect(result.data).toBeDefined()
            expect(result.data.transactions).toBeDefined()

            // Property 1: Should return at most 5 transactions
            expect(result.data.transactions.length).toBeLessThanOrEqual(5)

            // Property 1: Should be ordered by date descending (newest first)
            const transactions = result.data.transactions
            for (let i = 0; i < transactions.length - 1; i++) {
              const currentDate = new Date(transactions[i].created_at || 0)
              const nextDate = new Date(transactions[i + 1].created_at || 0)
              expect(currentDate.getTime()).toBeGreaterThanOrEqual(nextDate.getTime())
            }

            await signOut()
          }
        ),
        { numRuns: 5 }
      )
    }, 180000)
  })

  describe('Property 2: Transaction display completeness', () => {
    /**
     * Feature: transaction-history-module, Property 2: Transaction display completeness
     * Validates: Requirements 1.3
     * 
     * For any transaction displayed in the UI, the rendered output should contain 
     * amount, category, date, mood emoji, and note fields (or placeholder for missing note).
     */
    it('should include all required fields in transaction data', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          amountArbitrary,
          categoryArbitrary,
          noteArbitrary,
          async (email, password, amount, category, note) => {
            // Create user
            let authResult = await signUp(email, password)
            let token: string | undefined

            if (authResult.error && authResult.error.message.includes('already registered')) {
              const signInResult = await signIn(email, password)
              token = signInResult.data?.session?.access_token
            } else {
              token = authResult.data?.session?.access_token
            }

            if (!token) {
              console.warn('Failed to get token')
              return
            }

            // Create a transaction
            await createTransaction(token, amount, category, note)

            // Fetch recent transactions
            const url = new URL('http://localhost:3000/api/transactions')
            url.searchParams.set('limit', '5')

            const getRequest = new Request(url.toString(), {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${token}`
              }
            })

            const response = await GET(getRequest as any)
            const result = await response.json()

            expect(response.status).toBe(200)
            expect(result.data).toBeDefined()
            expect(result.data.transactions).toBeDefined()
            expect(result.data.transactions.length).toBeGreaterThan(0)

            // Property 2: Each transaction should have all required fields
            const transaction = result.data.transactions[0]
            
            // Amount field must be present and numeric
            expect(transaction.amount).toBeDefined()
            expect(typeof transaction.amount).toBe('number')
            
            // Category field must be present
            expect(transaction.category).toBeDefined()
            expect(typeof transaction.category).toBe('string')
            
            // Date field must be present
            expect(transaction.created_at).toBeDefined()
            expect(typeof transaction.created_at).toBe('string')
            
            // Mood field should be present (can be null/undefined)
            // The component handles this with emotionToEmoji
            expect('mood' in transaction).toBe(true)
            
            // Note field should be present (can be null/undefined/empty)
            expect('note' in transaction).toBe(true)

            await signOut()
          }
        ),
        { numRuns: 10 }
      )
    }, 180000)
  })
})
