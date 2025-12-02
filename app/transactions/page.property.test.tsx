/**
 * Property-based tests for AllTransactionsPage
 * Using fast-check for property-based testing
 */

import { describe, it, expect, beforeAll } from 'vitest'
import * as fc from 'fast-check'
import { GET } from '@/app/api/transactions/route'
import { PUT } from '@/app/api/transactions/update/route'
import { DELETE } from '@/app/api/transactions/delete/route'

// Feature: transaction-history-module, Property 5: Authentication requirement
// **Validates: Requirements 2.4**

const skipTests = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
                  !process.env.SUPABASE_SERVICE_ROLE_KEY

beforeAll(() => {
  if (skipTests) {
    console.warn('Skipping AllTransactionsPage property tests: Required environment variables not configured')
  }
})

describe('AllTransactionsPage - Property 5: Authentication requirement', () => {
  /**
   * Property: For any transaction endpoint request without authentication,
   * the system should reject the request with 401 status
   */
  it('should reject unauthenticated GET requests to /api/transactions', async () => {
    if (skipTests) return

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          limit: fc.integer({ min: 1, max: 100 }),
          offset: fc.integer({ min: 0, max: 1000 }),
          sortBy: fc.constantFrom('date', 'amount', 'category'),
          sortOrder: fc.constantFrom('asc', 'desc'),
        }),
        async (queryParams) => {
          // Build query string
          const params = new URLSearchParams()
          params.append('limit', queryParams.limit.toString())
          params.append('offset', queryParams.offset.toString())
          params.append('sortBy', queryParams.sortBy)
          params.append('sortOrder', queryParams.sortOrder)

          // Make request without Authorization header
          const mockRequest = new Request(`http://localhost:3000/api/transactions?${params.toString()}`, {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
            },
          })

          const response = await GET(mockRequest as any)

          // Property: For any query parameters, unauthenticated requests should be rejected
          expect(response.status).toBe(401)

          const data = await response.json()
          expect(data.error).toBeDefined()
        }
      ),
      { numRuns: 100 }
    )
  })

  it('should reject unauthenticated PUT requests to /api/transactions/update', async () => {
    if (skipTests) return

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          id: fc.uuid(),
          amount: fc.double({ min: 0.01, max: 10000, noNaN: true }),
          category: fc.constantFrom('groceries', 'dining', 'entertainment', 'shopping'),
          note: fc.string({ minLength: 0, maxLength: 100 }),
        }),
        async (updateData) => {
          // Make request without Authorization header
          const mockRequest = new Request('http://localhost:3000/api/transactions/update', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(updateData),
          })

          const response = await PUT(mockRequest as any)

          // Property: Unauthenticated update requests should be rejected
          expect(response.status).toBe(401)

          const data = await response.json()
          expect(data.error).toBeDefined()
        }
      ),
      { numRuns: 100 }
    )
  })

  it('should reject unauthenticated DELETE requests to /api/transactions/delete', async () => {
    if (skipTests) return

    await fc.assert(
      fc.asyncProperty(
        fc.record({
          id: fc.uuid(),
          hard: fc.boolean(),
        }),
        async (deleteData) => {
          // Make request without Authorization header
          const mockRequest = new Request('http://localhost:3000/api/transactions/delete', {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(deleteData),
          })

          const response = await DELETE(mockRequest as any)

          // Property: Unauthenticated delete requests should be rejected
          expect(response.status).toBe(401)

          const data = await response.json()
          expect(data.error).toBeDefined()
        }
      ),
      { numRuns: 100 }
    )
  })
})
