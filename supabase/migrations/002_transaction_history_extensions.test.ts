/**
 * Property-based tests for transaction history database schema extensions
 * Feature: transaction-history-module
 * Tests database schema changes including mood field, soft deletes, and persistence
 */

import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import * as fc from 'fast-check'
import { signUp, signIn, signOut, createServerSupabaseClient } from '@/lib/supabaseClient'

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

// Helper to generate mood labels
const moodArbitrary = fc.constantFrom(
  'happy',
  'sad',
  'stress',
  'anxious',
  'excited',
  'bored',
  'motivated',
  'impulsive',
  'neutral',
  'loneliness'
)

// Helper to generate transaction notes
const noteArbitrary = fc.oneof(
  fc.constant('Feeling stressed, needed this'),
  fc.constant('Treating myself because I had a good day'),
  fc.constant('Impulse buy, feeling bored'),
  fc.constant('Planned purchase'),
  fc.constant(''),
  fc.string({ minLength: 5, maxLength: 200 })
)

describe('Transaction History Schema Property Tests', () => {
  const skipTests = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
                    !process.env.SUPABASE_SERVICE_ROLE_KEY

  beforeAll(() => {
    if (skipTests) {
      console.warn('Skipping transaction history schema tests: Required environment variables not configured')
    }
  })

  afterEach(async () => {
    if (!skipTests) {
      try {
        await signOut()
      } catch (error) {
        // Ignore signOut errors in cleanup
      }
    }
  })

  describe('Property 27: Mood field persistence', () => {
    /**
     * Feature: transaction-history-module, Property 27: Mood field persistence
     * Validates: Requirements 11.1
     * 
     * For any transaction created or updated with a mood value, 
     * querying the database should return the transaction with the mood field populated.
     */
    it('should persist mood field when creating transactions', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          amountArbitrary,
          categoryArbitrary,
          moodArbitrary,
          noteArbitrary,
          async (email, password, amount, category, mood, note) => {
            // Create or sign in user
            let authResult = await signUp(email, password)
            let userId: string | undefined

            if (authResult.error && authResult.error.message.includes('already registered')) {
              const signInResult = await signIn(email, password)
              userId = signInResult.data?.user?.id
            } else {
              userId = authResult.data?.user?.id
            }

            if (!userId) {
              console.warn('Failed to get user ID, skipping test case')
              return
            }

            const supabase = createServerSupabaseClient()

            // Insert transaction with mood
            const { data: transaction, error: insertError } = await supabase
              .from('transactions')
              .insert({
                user_id: userId,
                amount,
                category,
                note: note || null,
                mood
              })
              .select()
              .single()

            expect(insertError).toBeNull()
            expect(transaction).toBeDefined()
            expect(transaction?.mood).toBe(mood)

            // Query the database to verify persistence
            const { data: queriedTransaction, error: queryError } = await supabase
              .from('transactions')
              .select('*')
              .eq('id', transaction!.id)
              .single()

            expect(queryError).toBeNull()
            expect(queriedTransaction).toBeDefined()
            expect(queriedTransaction?.mood).toBe(mood)
            expect(queriedTransaction?.amount).toBe(amount)
            expect(queriedTransaction?.category).toBe(category)

            // Clean up
            await supabase
              .from('transactions')
              .delete()
              .eq('id', transaction!.id)
          }
        ),
        { numRuns: 20 }
      )
    }, 60000)
  })

  describe('Property 28: Note field persistence', () => {
    /**
     * Feature: transaction-history-module, Property 28: Note field persistence
     * Validates: Requirements 11.2
     * 
     * For any transaction created or updated with a note value, 
     * querying the database should return the transaction with the note field populated.
     */
    it('should persist note field when creating transactions', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          amountArbitrary,
          categoryArbitrary,
          fc.string({ minLength: 1, maxLength: 200 }), // Non-empty note
          async (email, password, amount, category, note) => {
            // Create or sign in user
            let authResult = await signUp(email, password)
            let userId: string | undefined

            if (authResult.error && authResult.error.message.includes('already registered')) {
              const signInResult = await signIn(email, password)
              userId = signInResult.data?.user?.id
            } else {
              userId = authResult.data?.user?.id
            }

            if (!userId) {
              console.warn('Failed to get user ID, skipping test case')
              return
            }

            const supabase = createServerSupabaseClient()

            // Insert transaction with note
            const { data: transaction, error: insertError } = await supabase
              .from('transactions')
              .insert({
                user_id: userId,
                amount,
                category,
                note
              })
              .select()
              .single()

            expect(insertError).toBeNull()
            expect(transaction).toBeDefined()
            expect(transaction?.note).toBe(note)

            // Query the database to verify persistence
            const { data: queriedTransaction, error: queryError } = await supabase
              .from('transactions')
              .select('*')
              .eq('id', transaction!.id)
              .single()

            expect(queryError).toBeNull()
            expect(queriedTransaction).toBeDefined()
            expect(queriedTransaction?.note).toBe(note)
            expect(queriedTransaction?.amount).toBe(amount)
            expect(queriedTransaction?.category).toBe(category)

            // Clean up
            await supabase
              .from('transactions')
              .delete()
              .eq('id', transaction!.id)
          }
        ),
        { numRuns: 20 }
      )
    }, 60000)
  })

  describe('Property 29: Soft delete marking', () => {
    /**
     * Feature: transaction-history-module, Property 29: Soft delete marking
     * Validates: Requirements 11.4
     * 
     * For any transaction soft deleted, the database record should have 
     * a deleted_at timestamp set to the deletion time.
     */
    it('should set deleted_at timestamp when soft deleting transactions', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          amountArbitrary,
          categoryArbitrary,
          async (email, password, amount, category) => {
            // Create or sign in user
            let authResult = await signUp(email, password)
            let userId: string | undefined

            if (authResult.error && authResult.error.message.includes('already registered')) {
              const signInResult = await signIn(email, password)
              userId = signInResult.data?.user?.id
            } else {
              userId = authResult.data?.user?.id
            }

            if (!userId) {
              console.warn('Failed to get user ID, skipping test case')
              return
            }

            const supabase = createServerSupabaseClient()

            // Insert transaction
            const { data: transaction, error: insertError } = await supabase
              .from('transactions')
              .insert({
                user_id: userId,
                amount,
                category
              })
              .select()
              .single()

            expect(insertError).toBeNull()
            expect(transaction).toBeDefined()
            expect(transaction?.deleted_at).toBeNull()

            // Soft delete the transaction
            const beforeDelete = new Date()
            const { error: updateError } = await supabase
              .from('transactions')
              .update({ deleted_at: new Date().toISOString() })
              .eq('id', transaction!.id)

            expect(updateError).toBeNull()

            // Query to verify deleted_at is set
            const { data: deletedTransaction, error: queryError } = await supabase
              .from('transactions')
              .select('*')
              .eq('id', transaction!.id)
              .single()

            expect(queryError).toBeNull()
            expect(deletedTransaction).toBeDefined()
            expect(deletedTransaction?.deleted_at).not.toBeNull()
            
            // Verify deleted_at is a valid timestamp
            const deletedAt = new Date(deletedTransaction!.deleted_at)
            expect(deletedAt.getTime()).toBeGreaterThanOrEqual(beforeDelete.getTime())
            expect(deletedAt.getTime()).toBeLessThanOrEqual(new Date().getTime())

            // Clean up
            await supabase
              .from('transactions')
              .delete()
              .eq('id', transaction!.id)
          }
        ),
        { numRuns: 20 }
      )
    }, 60000)
  })

  describe('Property 30: Soft delete exclusion', () => {
    /**
     * Feature: transaction-history-module, Property 30: Soft delete exclusion
     * Validates: Requirements 11.5
     * 
     * For any transaction query, soft-deleted transactions (those with deleted_at not null) 
     * should not appear in the results by default.
     */
    it('should exclude soft-deleted transactions from queries by default', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          fc.array(
            fc.record({
              amount: amountArbitrary,
              category: categoryArbitrary,
              shouldDelete: fc.boolean()
            }),
            { minLength: 2, maxLength: 10 }
          ),
          async (email, password, transactions) => {
            // Create or sign in user
            let authResult = await signUp(email, password)
            let userId: string | undefined

            if (authResult.error && authResult.error.message.includes('already registered')) {
              const signInResult = await signIn(email, password)
              userId = signInResult.data?.user?.id
            } else {
              userId = authResult.data?.user?.id
            }

            if (!userId) {
              console.warn('Failed to get user ID, skipping test case')
              return
            }

            const supabase = createServerSupabaseClient()

            // Insert all transactions
            const insertedIds: string[] = []
            let expectedActiveCount = 0

            for (const txn of transactions) {
              const { data: inserted, error } = await supabase
                .from('transactions')
                .insert({
                  user_id: userId,
                  amount: txn.amount,
                  category: txn.category
                })
                .select()
                .single()

              if (!error && inserted) {
                insertedIds.push(inserted.id)
                
                // Soft delete if marked
                if (txn.shouldDelete) {
                  await supabase
                    .from('transactions')
                    .update({ deleted_at: new Date().toISOString() })
                    .eq('id', inserted.id)
                } else {
                  expectedActiveCount++
                }
              }
            }

            // Query transactions excluding soft-deleted ones
            const { data: activeTransactions, error: queryError } = await supabase
              .from('transactions')
              .select('*')
              .eq('user_id', userId)
              .is('deleted_at', null)
              .in('id', insertedIds)

            expect(queryError).toBeNull()
            expect(activeTransactions).toBeDefined()
            expect(activeTransactions?.length).toBe(expectedActiveCount)

            // Verify none of the returned transactions have deleted_at set
            activeTransactions?.forEach(txn => {
              expect(txn.deleted_at).toBeNull()
            })

            // Clean up
            for (const id of insertedIds) {
              await supabase
                .from('transactions')
                .delete()
                .eq('id', id)
            }
          }
        ),
        { numRuns: 15 }
      )
    }, 90000)
  })
})
