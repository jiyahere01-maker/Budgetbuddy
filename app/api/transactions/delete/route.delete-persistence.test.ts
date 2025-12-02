/**
 * Property-based test for transaction deletion
 * Feature: transaction-history-module, Property 19: Transaction deletion
 * Validates: Requirements 7.3
 */

import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest'
import * as fc from 'fast-check'
import { createServerSupabaseClient } from '@/lib/supabaseClient'
import { DELETE } from './route'
import { NextRequest } from 'next/server'

const skipTests = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
                  !process.env.SUPABASE_SERVICE_ROLE_KEY

beforeAll(() => {
  if (skipTests) {
    console.warn('Skipping Property 19 tests: Required environment variables not configured')
  }
})

describe('Property 19: Transaction deletion', () => {
  let testUserId: string
  let testToken: string
  let createdTransactionIds: string[] = []

  beforeEach(async () => {
    if (skipTests) return
    
    // Create a test user and get auth token
    const supabase = createServerSupabaseClient()
    
    // Create test user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: `test-delete-${Date.now()}-${Math.random()}@example.com`,
      password: 'testpassword123',
      email_confirm: true
    })

    if (authError || !authData.user) {
      throw new Error('Failed to create test user')
    }

    testUserId = authData.user.id
    
    // Use user ID as token for testing
    testToken = authData.user.id
  })

  afterEach(async () => {
    if (skipTests) return
    
    // Clean up any remaining transactions and test user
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

  it('should remove deleted transactions from queries - for any transaction deletion confirmed, querying the database should not return the deleted transaction', async () => {
    if (skipTests) return
    
    await fc.assert(
      fc.asyncProperty(
        // Generate random transaction data and delete type
        fc.record({
          amount: fc.double({ min: 0.01, max: 10000, noNaN: true }),
          category: fc.constantFrom('groceries', 'dining', 'entertainment', 'transport', 'utilities'),
          note: fc.option(fc.string({ minLength: 1, maxLength: 200 }), { nil: undefined }),
          hardDelete: fc.boolean()
        }),
        async ({ amount, category, note, hardDelete }) => {
          const supabase = createServerSupabaseClient()

          // Create transaction
          const { data: transaction, error: createError } = await supabase
            .from('transactions')
            .insert({
              user_id: testUserId,
              amount: amount,
              category: category,
              note: note || null
            })
            .select()
            .single()

          if (createError || !transaction) {
            throw new Error('Failed to create test transaction')
          }

          createdTransactionIds.push(transaction.id!)

          // Create delete request
          const deleteBody = {
            id: transaction.id,
            hard: hardDelete
          }

          // Create mock request
          const request = new NextRequest('http://localhost:3000/api/transactions/delete', {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${testToken}`
            },
            body: JSON.stringify(deleteBody)
          })

          // Call DELETE endpoint
          const response = await DELETE(request)
          const responseData = await response.json()

          // Verify response is successful
          expect(response.status).toBe(200)
          expect(responseData.data).toBeDefined()
          expect(responseData.data.success).toBe(true)

          // Query database to verify deletion behavior
          const { data: queriedTransaction, error: queryError } = await supabase
            .from('transactions')
            .select('*')
            .eq('id', transaction.id)
            .is('deleted_at', null) // Standard query excludes soft-deleted
            .single()

          if (hardDelete) {
            // Hard delete: transaction should not exist at all
            expect(queryError).toBeDefined()
            expect(queryError?.code).toBe('PGRST116') // No rows returned
            expect(queriedTransaction).toBeNull()

            // Verify it's truly gone (even without deleted_at filter)
            const { data: anyTransaction } = await supabase
              .from('transactions')
              .select('*')
              .eq('id', transaction.id)
              .single()
            
            expect(anyTransaction).toBeNull()
          } else {
            // Soft delete: transaction should not appear in standard queries
            expect(queryError).toBeDefined()
            expect(queryError?.code).toBe('PGRST116') // No rows returned
            expect(queriedTransaction).toBeNull()

            // But should still exist with deleted_at set
            const { data: softDeletedTransaction } = await supabase
              .from('transactions')
              .select('*')
              .eq('id', transaction.id)
              .not('deleted_at', 'is', null)
              .single()
            
            expect(softDeletedTransaction).toBeDefined()
            expect(softDeletedTransaction!.deleted_at).toBeDefined()
            expect(softDeletedTransaction!.deleted_at).not.toBeNull()
          }

          return true
        }
      ),
      { numRuns: 100 }
    )
  })
})
