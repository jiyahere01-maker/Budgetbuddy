/**
 * Unit tests for GET /api/transactions edge cases
 * Feature: transaction-history-module
 */

import { describe, it, expect, beforeAll } from 'vitest'
import { GET } from './route'
import { signUp, signIn, signOut } from '@/lib/supabaseClient'
import { TransactionListResponse } from '@/types'

const skipTests = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
                  !process.env.SUPABASE_SERVICE_ROLE_KEY ||
                  !process.env.OPENAI_API_KEY

beforeAll(() => {
  if (skipTests) {
    console.warn('Skipping GET /api/transactions edge case tests')
  }
})

describe('GET /api/transactions Edge Cases', () => {
  describe('Authentication', () => {
    it('should return 401 for unauthenticated requests', async () => {
      const request = new Request('http://localhost:3000/api/transactions', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      const response = await GET(request as any)
      const data = await response.json() as TransactionListResponse

      expect(response.status).toBe(401)
      expect(data.error).toBeDefined()
      expect(data.error).toContain('Authentication required')
    })

    it('should return 401 for invalid authorization token', async () => {
      if (skipTests) return

      const request = new Request('http://localhost:3000/api/transactions', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer invalid_token_12345'
        }
      })

      const response = await GET(request as any)
      const data = await response.json() as TransactionListResponse

      expect(response.status).toBe(401)
      expect(data.error).toBeDefined()
    })
  })

  describe('Query Parameter Validation', () => {
    it('should return 400 for invalid limit parameter', async () => {
      if (skipTests) return

      const email = `test-${Date.now()}@example.com`
      const password = 'testpass123'
      await signUp(email, password)
      const { data: signInData } = await signIn(email, password)
      const token = signInData?.session?.access_token

      if (!token) {
        throw new Error('Failed to get auth token')
      }

      const url = new URL('http://localhost:3000/api/transactions')
      url.searchParams.set('limit', '200') // Exceeds max of 100

      const request = new Request(url.toString(), {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      const response = await GET(request as any)
      const data = await response.json() as TransactionListResponse

      expect(response.status).toBe(400)
      expect(data.error).toBeDefined()
      expect(data.error).toContain('limit')

      await signOut()
    }, 30000)

    it('should return 400 for negative offset parameter', async () => {
      if (skipTests) return

      const email = `test-${Date.now()}@example.com`
      const password = 'testpass123'
      await signUp(email, password)
      const { data: signInData } = await signIn(email, password)
      const token = signInData?.session?.access_token

      if (!token) {
        throw new Error('Failed to get auth token')
      }

      const url = new URL('http://localhost:3000/api/transactions')
      url.searchParams.set('offset', '-5')

      const request = new Request(url.toString(), {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      const response = await GET(request as any)
      const data = await response.json() as TransactionListResponse

      expect(response.status).toBe(400)
      expect(data.error).toBeDefined()
      expect(data.error).toContain('offset')

      await signOut()
    }, 30000)

    it('should return 400 for invalid date format', async () => {
      if (skipTests) return

      const email = `test-${Date.now()}@example.com`
      const password = 'testpass123'
      await signUp(email, password)
      const { data: signInData } = await signIn(email, password)
      const token = signInData?.session?.access_token

      if (!token) {
        throw new Error('Failed to get auth token')
      }

      const url = new URL('http://localhost:3000/api/transactions')
      url.searchParams.set('startDate', 'not-a-date')

      const request = new Request(url.toString(), {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      const response = await GET(request as any)
      const data = await response.json() as TransactionListResponse

      expect(response.status).toBe(400)
      expect(data.error).toBeDefined()
      expect(data.error).toContain('date')

      await signOut()
    }, 30000)

    it('should return 400 for invalid sortBy parameter', async () => {
      if (skipTests) return

      const email = `test-${Date.now()}@example.com`
      const password = 'testpass123'
      await signUp(email, password)
      const { data: signInData } = await signIn(email, password)
      const token = signInData?.session?.access_token

      if (!token) {
        throw new Error('Failed to get auth token')
      }

      const url = new URL('http://localhost:3000/api/transactions')
      url.searchParams.set('sortBy', 'invalid_field')

      const request = new Request(url.toString(), {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      const response = await GET(request as any)
      const data = await response.json() as TransactionListResponse

      expect(response.status).toBe(400)
      expect(data.error).toBeDefined()
      expect(data.error).toContain('sortBy')

      await signOut()
    }, 30000)

    it('should return 400 for invalid sortOrder parameter', async () => {
      if (skipTests) return

      const email = `test-${Date.now()}@example.com`
      const password = 'testpass123'
      await signUp(email, password)
      const { data: signInData } = await signIn(email, password)
      const token = signInData?.session?.access_token

      if (!token) {
        throw new Error('Failed to get auth token')
      }

      const url = new URL('http://localhost:3000/api/transactions')
      url.searchParams.set('sortOrder', 'invalid_order')

      const request = new Request(url.toString(), {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      const response = await GET(request as any)
      const data = await response.json() as TransactionListResponse

      expect(response.status).toBe(400)
      expect(data.error).toBeDefined()
      expect(data.error).toContain('sortOrder')

      await signOut()
    }, 30000)
  })

  describe('Empty Results', () => {
    it('should return empty array when no transactions exist', async () => {
      if (skipTests) return

      const email = `test-${Date.now()}@example.com`
      const password = 'testpass123'
      await signUp(email, password)
      const { data: signInData } = await signIn(email, password)
      const token = signInData?.session?.access_token

      if (!token) {
        throw new Error('Failed to get auth token')
      }

      const request = new Request('http://localhost:3000/api/transactions', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      const response = await GET(request as any)
      const data = await response.json() as TransactionListResponse

      expect(response.status).toBe(200)
      expect(data.data).toBeDefined()
      expect(data.data!.transactions).toEqual([])
      expect(data.data!.total).toBe(0)

      await signOut()
    }, 30000)
  })
})
