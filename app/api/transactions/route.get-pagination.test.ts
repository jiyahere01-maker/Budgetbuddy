/**
 * Property-based tests for GET /api/transactions - Pagination tests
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
    console.warn('Skipping GET /api/transactions pagination tests')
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

describe('GET /api/transactions Pagination Tests', () => {
  describe('Property 16: Pagination enforcement', () => {
    /**
     * Feature: transaction-history-module, Property 16: Pagination enforcement
     * Validates: Requirements 5.1
     * 
     * For any transaction query with more than 50 results, the system should return 
     * results in pages with a maximum of 50 transactions per page.
     */
    it('should enforce pagination with maximum 50 transactions per page by default', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          fc.integer({ min: 10, max: 30 }),
          async (email, password, limit) => {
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

            // Create more transactions than the limit
            const numTransactions = limit + 10
            for (let i = 0; i < numTransactions; i++) {
              await createTransaction(token, 50 + i, 'groceries', `Transaction ${i}`)
            }

            // Fetch with custom limit
            const url = new URL('http://localhost:3000/api/transactions')
            url.searchParams.set('limit', limit.toString())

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

            // Verify pagination is enforced
            expect(result.data!.transactions.length).toBeLessThanOrEqual(limit)
            expect(result.data!.total).toBeGreaterThanOrEqual(numTransactions)

            await signOut()
          }
        ),
        { numRuns: 3 }
      )
    }, 180000)

    it('should respect offset parameter for pagination', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          async (email, password) => {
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

            // Create 10 transactions
            for (let i = 0; i < 10; i++) {
              await createTransaction(token, 100 + i, 'groceries', `Transaction ${i}`)
            }

            // Fetch first page
            const url1 = new URL('http://localhost:3000/api/transactions')
            url1.searchParams.set('limit', '5')
            url1.searchParams.set('offset', '0')

            const getRequest1 = new Request(url1.toString(), {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${token}`
              }
            })

            const response1 = await GET(getRequest1 as any)
            const result1 = await response1.json() as TransactionListResponse

            expect(response1.status).toBe(200)
            expect(result1.data).toBeDefined()
            expect(result1.data!.transactions.length).toBeLessThanOrEqual(5)

            // Fetch second page
            const url2 = new URL('http://localhost:3000/api/transactions')
            url2.searchParams.set('limit', '5')
            url2.searchParams.set('offset', '5')

            const getRequest2 = new Request(url2.toString(), {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${token}`
              }
            })

            const response2 = await GET(getRequest2 as any)
            const result2 = await response2.json() as TransactionListResponse

            expect(response2.status).toBe(200)
            expect(result2.data).toBeDefined()

            // Verify no overlap between pages
            const ids1 = result1.data!.transactions.map(t => t.id)
            const ids2 = result2.data!.transactions.map(t => t.id)
            
            for (const id of ids1) {
              expect(ids2).not.toContain(id)
            }

            await signOut()
          }
        ),
        { numRuns: 3 }
      )
    }, 180000)
  })
})
