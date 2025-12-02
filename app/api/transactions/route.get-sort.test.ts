/**
 * Property-based tests for GET /api/transactions - Sorting tests
 * Feature: transaction-history-module
 */

import { describe, it, expect, beforeAll } from 'vitest'
import * as fc from 'fast-check'
import { GET, POST } from './route'
import { signUp, signIn, signOut } from '@/lib/supabaseClient'
import { TransactionListResponse, TransactionApiResponse, Transaction } from '@/types'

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
    console.warn('Skipping GET /api/transactions sorting tests')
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

describe('GET /api/transactions Sorting Tests', () => {
  describe('Property 11: Date sort descending', () => {
    /**
     * Feature: transaction-history-module, Property 11: Date sort descending
     * Validates: Requirements 4.1
     * 
     * For any transaction list sorted by date descending, each transaction should have 
     * a created_at timestamp less than or equal to the previous transaction.
     */
    it('should sort transactions by date in descending order', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          fc.array(fc.tuple(amountArbitrary, categoryArbitrary, noteArbitrary), { minLength: 3, maxLength: 8 }),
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

            // Create transactions with delays to ensure different timestamps
            for (const [amount, category, note] of transactions) {
              await createTransaction(token, amount, category, note)
              await new Promise(resolve => setTimeout(resolve, 100))
            }

            // Fetch with date sort descending (default)
            const url = new URL('http://localhost:3000/api/transactions')
            url.searchParams.set('sortBy', 'date')
            url.searchParams.set('sortOrder', 'desc')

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

            // Verify descending order
            const fetchedTransactions = result.data!.transactions
            for (let i = 1; i < fetchedTransactions.length; i++) {
              const prevDate = new Date(fetchedTransactions[i - 1].created_at!).getTime()
              const currDate = new Date(fetchedTransactions[i].created_at!).getTime()
              expect(prevDate).toBeGreaterThanOrEqual(currDate)
            }

            await signOut()
          }
        ),
        { numRuns: 3 }
      )
    }, 180000)
  })

  describe('Property 12: Date sort ascending', () => {
    /**
     * Feature: transaction-history-module, Property 12: Date sort ascending
     * Validates: Requirements 4.2
     * 
     * For any transaction list sorted by date ascending, each transaction should have 
     * a created_at timestamp greater than or equal to the previous transaction.
     */
    it('should sort transactions by date in ascending order', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          fc.array(fc.tuple(amountArbitrary, categoryArbitrary, noteArbitrary), { minLength: 3, maxLength: 8 }),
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

            // Create transactions with delays
            for (const [amount, category, note] of transactions) {
              await createTransaction(token, amount, category, note)
              await new Promise(resolve => setTimeout(resolve, 100))
            }

            // Fetch with date sort ascending
            const url = new URL('http://localhost:3000/api/transactions')
            url.searchParams.set('sortBy', 'date')
            url.searchParams.set('sortOrder', 'asc')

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

            // Verify ascending order
            const fetchedTransactions = result.data!.transactions
            for (let i = 1; i < fetchedTransactions.length; i++) {
              const prevDate = new Date(fetchedTransactions[i - 1].created_at!).getTime()
              const currDate = new Date(fetchedTransactions[i].created_at!).getTime()
              expect(prevDate).toBeLessThanOrEqual(currDate)
            }

            await signOut()
          }
        ),
        { numRuns: 3 }
      )
    }, 180000)
  })

  describe('Property 13: Amount sort descending', () => {
    /**
     * Feature: transaction-history-module, Property 13: Amount sort descending
     * Validates: Requirements 4.3
     * 
     * For any transaction list sorted by amount descending, each transaction should have 
     * an amount less than or equal to the previous transaction.
     */
    it('should sort transactions by amount in descending order', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          fc.array(fc.tuple(amountArbitrary, categoryArbitrary, noteArbitrary), { minLength: 3, maxLength: 8 }),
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
            for (const [amount, category, note] of transactions) {
              await createTransaction(token, amount, category, note)
            }

            // Fetch with amount sort descending
            const url = new URL('http://localhost:3000/api/transactions')
            url.searchParams.set('sortBy', 'amount')
            url.searchParams.set('sortOrder', 'desc')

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

            // Verify descending order by amount
            const fetchedTransactions = result.data!.transactions
            for (let i = 1; i < fetchedTransactions.length; i++) {
              expect(fetchedTransactions[i - 1].amount).toBeGreaterThanOrEqual(fetchedTransactions[i].amount)
            }

            await signOut()
          }
        ),
        { numRuns: 3 }
      )
    }, 180000)
  })

  describe('Property 14: Amount sort ascending', () => {
    /**
     * Feature: transaction-history-module, Property 14: Amount sort ascending
     * Validates: Requirements 4.4
     * 
     * For any transaction list sorted by amount ascending, each transaction should have 
     * an amount greater than or equal to the previous transaction.
     */
    it('should sort transactions by amount in ascending order', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          fc.array(fc.tuple(amountArbitrary, categoryArbitrary, noteArbitrary), { minLength: 3, maxLength: 8 }),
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
            for (const [amount, category, note] of transactions) {
              await createTransaction(token, amount, category, note)
            }

            // Fetch with amount sort ascending
            const url = new URL('http://localhost:3000/api/transactions')
            url.searchParams.set('sortBy', 'amount')
            url.searchParams.set('sortOrder', 'asc')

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

            // Verify ascending order by amount
            const fetchedTransactions = result.data!.transactions
            for (let i = 1; i < fetchedTransactions.length; i++) {
              expect(fetchedTransactions[i - 1].amount).toBeLessThanOrEqual(fetchedTransactions[i].amount)
            }

            await signOut()
          }
        ),
        { numRuns: 3 }
      )
    }, 180000)
  })

  describe('Property 15: Category sort alphabetical', () => {
    /**
     * Feature: transaction-history-module, Property 15: Category sort alphabetical
     * Validates: Requirements 4.5
     * 
     * For any transaction list sorted by category, each transaction should have a category 
     * that is alphabetically greater than or equal to the previous transaction's category.
     */
    it('should sort transactions by category alphabetically', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          fc.array(fc.tuple(amountArbitrary, categoryArbitrary, noteArbitrary), { minLength: 5, maxLength: 10 }),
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
            for (const [amount, category, note] of transactions) {
              await createTransaction(token, amount, category, note)
            }

            // Fetch with category sort
            const url = new URL('http://localhost:3000/api/transactions')
            url.searchParams.set('sortBy', 'category')
            url.searchParams.set('sortOrder', 'asc')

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

            // Verify alphabetical order by category
            const fetchedTransactions = result.data!.transactions
            for (let i = 1; i < fetchedTransactions.length; i++) {
              const prevCategory = fetchedTransactions[i - 1].category || ''
              const currCategory = fetchedTransactions[i].category || ''
              expect(prevCategory.localeCompare(currCategory)).toBeLessThanOrEqual(0)
            }

            await signOut()
          }
        ),
        { numRuns: 3 }
      )
    }, 180000)
  })
})
