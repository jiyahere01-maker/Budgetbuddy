/**
 * Property-based tests for GET /api/transactions - Search and composition tests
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

const skipTests = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
                  !process.env.SUPABASE_SERVICE_ROLE_KEY ||
                  !process.env.OPENAI_API_KEY

beforeAll(() => {
  if (skipTests) {
    console.warn('Skipping GET /api/transactions search tests')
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

describe('GET /api/transactions Search Tests', () => {
  describe('Property 9: Search text filtering', () => {
    /**
     * Feature: transaction-history-module, Property 9: Search text filtering
     * Validates: Requirements 3.4
     * 
     * For any search text applied, all returned transactions should have notes 
     * containing the search text (case-insensitive).
     */
    it('should only return transactions with notes containing the search text', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          fc.constantFrom('stress', 'happy', 'planned', 'impulse'),
          async (email, password, searchTerm) => {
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

            // Create transactions with and without the search term
            await createTransaction(token, 50, 'groceries', `Feeling ${searchTerm} today`)
            await createTransaction(token, 100, 'dining', `This is a ${searchTerm} purchase`)
            await createTransaction(token, 75, 'entertainment', 'No keyword here')
            await createTransaction(token, 200, 'shopping', 'Different note entirely')

            // Fetch with search filter
            const url = new URL('http://localhost:3000/api/transactions')
            url.searchParams.set('search', searchTerm)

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

            // Verify all returned transactions contain the search term
            for (const transaction of result.data!.transactions) {
              expect(transaction.note?.toLowerCase()).toContain(searchTerm.toLowerCase())
            }

            await signOut()
          }
        ),
        { numRuns: 3 }
      )
    }, 180000)
  })

  describe('Property 10: Multiple filter composition', () => {
    /**
     * Feature: transaction-history-module, Property 10: Multiple filter composition
     * Validates: Requirements 3.5
     * 
     * For any combination of filters applied simultaneously, all returned transactions 
     * should satisfy every filter criterion (AND logic).
     */
    it('should return transactions matching all applied filters', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          categoryArbitrary,
          fc.double({ min: 50, max: 100, noNaN: true }),
          fc.double({ min: 100, max: 200, noNaN: true }),
          async (email, password, filterCategory, minAmount, maxAmount) => {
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

            // Create transactions with various combinations
            await createTransaction(token, 75, filterCategory, 'test note')
            await createTransaction(token, 150, filterCategory, 'test note')
            await createTransaction(token, 75, 'other', 'test note')
            await createTransaction(token, 250, filterCategory, 'test note')

            // Fetch with multiple filters
            const url = new URL('http://localhost:3000/api/transactions')
            url.searchParams.set('category', filterCategory)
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

            // Verify all returned transactions match ALL filters
            for (const transaction of result.data!.transactions) {
              expect(transaction.category).toBe(filterCategory)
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
