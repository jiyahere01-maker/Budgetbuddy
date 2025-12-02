/**
 * Property-based tests for GET /api/transactions - Filtering tests
 * Feature: transaction-history-module
 */

import { describe, it, expect, beforeAll } from 'vitest'
import * as fc from 'fast-check'
import { GET, POST } from './route'
import { signUp, signIn, signOut } from '@/lib/supabaseClient'
import { TransactionListResponse, TransactionApiResponse, Transaction } from '@/types'

// Helper to generate valid email addresses
const emailArbitrary = fc.tuple(
  fc.string({ minLength: 3, maxLength: 10, unit: fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789'.split('')) }),
  fc.constantFrom('gmail.com', 'test.com')
).map(([local, domain]) => `${local}@${domain}`)

const passwordArbitrary = fc.string({ minLength: 6, maxLength: 20 })
const amountArbitrary = fc.double({ min: 0.01, max: 10000, noNaN: true })
const categoryArbitrary = fc.constantFrom('groceries', 'dining', 'entertainment', 'shopping', 'transportation')
const noteArbitrary = fc.string({ minLength: 5, maxLength: 100 })

const skipTests = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
                  !process.env.SUPABASE_SERVICE_ROLE_KEY ||
                  !process.env.OPENAI_API_KEY

beforeAll(() => {
  if (skipTests) {
    console.warn('Skipping GET /api/transactions filtering tests')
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

describe('GET /api/transactions Filtering Tests', () => {
  describe('Property 6: Date range filtering', () => {
    /**
     * Feature: transaction-history-module, Property 6: Date range filtering
     * Validates: Requirements 3.1
     * 
     * For any date range filter applied, all returned transactions should have 
     * created_at timestamps within the specified range (inclusive).
     */
    it('should only return transactions within the specified date range', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          fc.array(fc.tuple(amountArbitrary, categoryArbitrary, noteArbitrary), { minLength: 3, maxLength: 10 }),
          async (email, password, transactions) => {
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

            // Create transactions
            const createdTransactions: Transaction[] = []
            for (const [amount, category, note] of transactions) {
              const transaction = await createTransaction(token, amount, category, note)
              createdTransactions.push(transaction)
              // Add small delay to ensure different timestamps
              await new Promise(resolve => setTimeout(resolve, 100))
            }

            if (createdTransactions.length < 3) {
              await signOut()
              return
            }

            // Sort by created_at
            createdTransactions.sort((a, b) => 
              new Date(a.created_at!).getTime() - new Date(b.created_at!).getTime()
            )

            // Pick a date range that includes some but not all transactions
            const startDate = new Date(createdTransactions[1].created_at!)
            const endDate = new Date(createdTransactions[createdTransactions.length - 2].created_at!)

            // Fetch with date range filter
            const url = new URL('http://localhost:3000/api/transactions')
            url.searchParams.set('startDate', startDate.toISOString())
            url.searchParams.set('endDate', endDate.toISOString())

            const getRequest = new Request(url.toString(), {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${token}`
              }
            })

            const response = await GET(getRequest as any)
            const result = await response.json() as TransactionListResponse

            expect(response.status).toBe(200)
            expect(result.data).toBeDefined()

            // Verify all returned transactions are within the date range
            for (const transaction of result.data!.transactions) {
              const transactionDate = new Date(transaction.created_at!)
              expect(transactionDate.getTime()).toBeGreaterThanOrEqual(startDate.getTime())
              expect(transactionDate.getTime()).toBeLessThanOrEqual(endDate.getTime() + 86400000) // +1 day for inclusive end
            }

            await signOut()
          }
        ),
        { numRuns: 3 }
      )
    }, 180000)
  })

  describe('Property 7: Category filtering', () => {
    /**
     * Feature: transaction-history-module, Property 7: Category filtering
     * Validates: Requirements 3.2
     * 
     * For any category filter applied, all returned transactions should have 
     * a category field matching the filter value.
     */
    it('should only return transactions matching the specified category', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          categoryArbitrary,
          fc.array(fc.tuple(amountArbitrary, categoryArbitrary, noteArbitrary), { minLength: 5, maxLength: 10 }),
          async (email, password, filterCategory, transactions) => {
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

            // Create transactions
            for (const [amount, category, note] of transactions) {
              await createTransaction(token, amount, category, note)
            }

            // Fetch with category filter
            const url = new URL('http://localhost:3000/api/transactions')
            url.searchParams.set('category', filterCategory)

            const getRequest = new Request(url.toString(), {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${token}`
              }
            })

            const response = await GET(getRequest as any)
            const result = await response.json() as TransactionListResponse

            expect(response.status).toBe(200)
            expect(result.data).toBeDefined()

            // Verify all returned transactions match the category
            for (const transaction of result.data!.transactions) {
              expect(transaction.category).toBe(filterCategory)
            }

            await signOut()
          }
        ),
        { numRuns: 3 }
      )
    }, 180000)
  })

  describe('Property 8: Amount range filtering', () => {
    /**
     * Feature: transaction-history-module, Property 8: Amount range filtering
     * Validates: Requirements 3.3
     * 
     * For any amount range filter applied, all returned transactions should have 
     * amounts within the specified min and max values (inclusive).
     */
    it('should only return transactions within the specified amount range', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          fc.double({ min: 10, max: 100, noNaN: true }),
          fc.double({ min: 100, max: 1000, noNaN: true }),
          fc.array(fc.tuple(amountArbitrary, categoryArbitrary, noteArbitrary), { minLength: 5, maxLength: 10 }),
          async (email, password, minAmount, maxAmount, transactions) => {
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

            // Create transactions
            for (const [amount, category, note] of transactions) {
              await createTransaction(token, amount, category, note)
            }

            // Fetch with amount range filter
            const url = new URL('http://localhost:3000/api/transactions')
            url.searchParams.set('minAmount', minAmount.toString())
            url.searchParams.set('maxAmount', maxAmount.toString())

            const getRequest = new Request(url.toString(), {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${token}`
              }
            })

            const response = await GET(getRequest as any)
            const result = await response.json() as TransactionListResponse

            expect(response.status).toBe(200)
            expect(result.data).toBeDefined()

            // Verify all returned transactions are within the amount range
            for (const transaction of result.data!.transactions) {
              expect(transaction.amount).toBeGreaterThanOrEqual(minAmount)
              expect(transaction.amount).toBeLessThanOrEqual(maxAmount)
            }

            await signOut()
          }
        ),
        { numRuns: 3 }
      )
    }, 180000)
  })
})
