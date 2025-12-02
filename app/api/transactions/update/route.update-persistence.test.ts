/**
 * Property-based test for transaction update persistence
 * Feature: transaction-history-module, Property 18: Transaction update persistence
 * Validates: Requirements 6.4
 */

import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest'
import * as fc from 'fast-check'
import { createServerSupabaseClient } from '@/lib/supabaseClient'
import { PUT } from './route'
import { NextRequest } from 'next/server'

const skipTests = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
                  !process.env.SUPABASE_SERVICE_ROLE_KEY

beforeAll(() => {
  if (skipTests) {
    console.warn('Skipping Property 18 tests: Required environment variables not configured')
  }
})

describe('Property 18: Transaction update persistence', () => {
  let testUserId: string
  let testToken: string
  let createdTransactionIds: string[] = []

  beforeEach(async () => {
    if (skipTests) return
    
    // Create a test user and get auth token
    const supabase = createServerSupabaseClient()
    
    // Create test user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: `test-update-${Date.now()}-${Math.random()}@example.com`,
      password: 'testpassword123',
      email_confirm: true
    })

    if (authError || !authData.user) {
      throw new Error('Failed to create test user')
    }

    testUserId = authData.user.id
    
    // Generate session token
    const { data: sessionData, error: sessionError } = await supabase.auth.admin.generateLink({
      type: 'magiclink',
      email: authData.user.email!
    })

    if (sessionError) {
      throw new Error('Failed to generate session')
    }

    // Extract token from the session
    testToken = authData.user.id // Use user ID as token for testing
  })

  afterEach(async () => {
    if (skipTests) return
    
    // Clean up created transactions and test user
    const supabase = createServerSupabaseClient()
    
    if (createdTransactionIds.length > 0) {
      await supabase
        .from('transactions')
        .delete()
        .in('id', createdTransactionIds)
    }

    if (testUserId) {
      await supabase.auth.admin.deleteUser(testUserId)
    }

    createdTransactionIds = []
  })

  it('should persist transaction updates - for any transaction update submitted, querying the database should return the updated values', async () => {
    if (skipTests) return
    
    await fc.assert(
      fc.asyncProperty(
        // Generate random transaction data
        fc.record({
          initialAmount: fc.double({ min: 0.01, max: 10000, noNaN: true }),
          initialCategory: fc.constantFrom('groceries', 'dining', 'entertainment', 'transport', 'utilities'),
          initialNote: fc.option(fc.string({ minLength: 1, maxLength: 200 }), { nil: undefined }),
          updateAmount: fc.option(fc.double({ min: 0.01, max: 10000, noNaN: true }), { nil: undefined }),
          updateCategory: fc.option(fc.constantFrom('groceries', 'dining', 'entertainment', 'transport', 'utilities', 'shopping'), { nil: undefined }),
          updateNote: fc.option(fc.string({ minLength: 1, maxLength: 200 }), { nil: undefined })
        }),
        async ({ initialAmount, initialCategory, initialNote, updateAmount, updateCategory, updateNote }) => {
          const supabase = createServerSupabaseClient()

          // Ensure at least one field is being updated
          if (updateAmount === undefined && updateCategory === undefined && updateNote === undefined) {
            // Skip this test case as it violates the "at least one field" requirement
            return true
          }

          // Create initial transaction
          const { data: transaction, error: createError } = await supabase
            .from('transactions')
            .insert({
              user_id: testUserId,
              amount: initialAmount,
              category: initialCategory,
              note: initialNote || null
            })
            .select()
            .single()

          if (createError || !transaction) {
            throw new Error('Failed to create test transaction')
          }

          createdTransactionIds.push(transaction.id!)

          // Build update request
          const updateBody: any = { id: transaction.id }
          if (updateAmount !== undefined) updateBody.amount = updateAmount
          if (updateCategory !== undefined) updateBody.category = updateCategory
          if (updateNote !== undefined) updateBody.note = updateNote

          // Create mock request
          const request = new NextRequest('http://localhost:3000/api/transactions/update', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${testToken}`
            },
            body: JSON.stringify(updateBody)
          })

          // Call PUT endpoint
          const response = await PUT(request)
          const responseData = await response.json()

          // Verify response is successful
          expect(response.status).toBe(200)
          expect(responseData.data).toBeDefined()

          // Query database to verify persistence
          const { data: queriedTransaction, error: queryError } = await supabase
            .from('transactions')
            .select('*')
            .eq('id', transaction.id)
            .single()

          expect(queryError).toBeNull()
          expect(queriedTransaction).toBeDefined()

          // Verify updated fields match what was submitted
          if (updateAmount !== undefined) {
            expect(queriedTransaction!.amount).toBe(updateAmount)
          } else {
            expect(queriedTransaction!.amount).toBe(initialAmount)
          }

          if (updateCategory !== undefined) {
            expect(queriedTransaction!.category).toBe(updateCategory)
          } else {
            expect(queriedTransaction!.category).toBe(initialCategory)
          }

          if (updateNote !== undefined) {
            expect(queriedTransaction!.note).toBe(updateNote)
          } else {
            expect(queriedTransaction!.note).toBe(initialNote || null)
          }

          return true
        }
      ),
      { numRuns: 100 }
    )
  })
})
