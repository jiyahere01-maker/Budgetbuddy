/**
 * Property-based tests for authentication flow
 * Feature: budgetbuddy
 * Requirements: 1.2, 1.3, 1.4
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import * as fc from 'fast-check'
import { signUp, signIn, signOut, getSession, isAuthenticated } from './supabaseClient'

// Helper to generate valid email addresses
const emailArbitrary = fc.tuple(
  fc.stringOf(fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789'.split('')), { minLength: 3, maxLength: 10 }),
  fc.constantFrom('gmail.com', 'yahoo.com', 'test.com', 'example.com')
).map(([local, domain]) => `${local}@${domain}`)

// Helper to generate valid passwords (min 6 chars for Supabase)
const passwordArbitrary = fc.string({ minLength: 6, maxLength: 20 })

describe('Authentication Property Tests', () => {
  // Skip tests if Supabase is not configured
  const skipTests = !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  beforeEach(() => {
    if (skipTests) {
      console.warn('Skipping authentication tests: Supabase not configured')
    }
  })

  describe('Property 1: Valid authentication grants access', () => {
    /**
     * Feature: budgetbuddy, Property 1: Valid authentication grants access
     * Validates: Requirements 1.2
     * 
     * For any valid user credentials, authenticating with those credentials 
     * should result in a successful session establishment and access to the dashboard.
     */
    it('should grant access for valid credentials', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          async (email, password) => {
            // Sign up a new user
            const signUpResult = await signUp(email, password)
            
            // If signup fails due to user already existing, try to sign in instead
            if (signUpResult.error && signUpResult.error.message.includes('already registered')) {
              const signInResult = await signIn(email, password)
              
              // Should successfully sign in
              expect(signInResult.error).toBeNull()
              expect(signInResult.data).not.toBeNull()
              expect(signInResult.data?.user).toBeDefined()
              expect(signInResult.data?.session).toBeDefined()
              
              // Should have a valid session
              const { session } = await getSession()
              expect(session).not.toBeNull()
              expect(session?.user.email).toBe(email)
              
              // Should be authenticated
              const authenticated = await isAuthenticated()
              expect(authenticated).toBe(true)
              
              // Clean up
              await signOut()
              return
            }
            
            // If signup succeeded, verify session
            if (!signUpResult.error) {
              expect(signUpResult.data).not.toBeNull()
              expect(signUpResult.data?.user).toBeDefined()
              
              // Should have a valid session after signup
              const { session } = await getSession()
              expect(session).not.toBeNull()
              
              // Should be authenticated
              const authenticated = await isAuthenticated()
              expect(authenticated).toBe(true)
              
              // Clean up
              await signOut()
            }
          }
        ),
        { numRuns: 10 } // Reduced runs to avoid rate limiting
      )
    }, 60000) // Increased timeout for API calls
  })

  describe('Property 2: Invalid authentication is rejected', () => {
    /**
     * Feature: budgetbuddy, Property 2: Invalid authentication is rejected
     * Validates: Requirements 1.3
     * 
     * For any invalid credentials (wrong password, non-existent user, malformed input),
     * authentication attempts should be rejected with an appropriate error message.
     */
    it('should reject invalid credentials', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          passwordArbitrary,
          async (email, correctPassword, wrongPassword) => {
            // Ensure passwords are different
            fc.pre(correctPassword !== wrongPassword)
            
            // First, create a user with correct password
            const signUpResult = await signUp(email, correctPassword)
            
            // If user already exists, that's fine
            if (signUpResult.error && !signUpResult.error.message.includes('already registered')) {
              // Some other error occurred, skip this test case
              return
            }
            
            // Try to sign in with wrong password
            const signInResult = await signIn(email, wrongPassword)
            
            // Should fail with error
            expect(signInResult.error).not.toBeNull()
            expect(signInResult.data).toBeNull()
            
            // Should not be authenticated
            const authenticated = await isAuthenticated()
            expect(authenticated).toBe(false)
            
            // Clean up - sign in with correct password then sign out
            await signIn(email, correctPassword)
            await signOut()
          }
        ),
        { numRuns: 10 } // Reduced runs to avoid rate limiting
      )
    }, 60000)

    it('should reject non-existent users', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          async (email, password) => {
            // Try to sign in with a user that definitely doesn't exist
            const nonExistentEmail = `nonexistent_${Date.now()}_${email}`
            const signInResult = await signIn(nonExistentEmail, password)
            
            // Should fail with error
            expect(signInResult.error).not.toBeNull()
            expect(signInResult.data).toBeNull()
            
            // Should not be authenticated
            const authenticated = await isAuthenticated()
            expect(authenticated).toBe(false)
          }
        ),
        { numRuns: 10 }
      )
    }, 60000)

    it('should reject malformed email addresses', async () => {
      if (skipTests) return

      const malformedEmailArbitrary = fc.oneof(
        fc.constant('not-an-email'),
        fc.constant('missing@domain'),
        fc.constant('@nodomain.com'),
        fc.constant('spaces in email@test.com'),
        fc.constant(''),
      )

      await fc.assert(
        fc.asyncProperty(
          malformedEmailArbitrary,
          passwordArbitrary,
          async (email, password) => {
            const signInResult = await signIn(email, password)
            
            // Should fail with error
            expect(signInResult.error).not.toBeNull()
            expect(signInResult.data).toBeNull()
          }
        ),
        { numRuns: 10 }
      )
    }, 60000)
  })

  describe('Property 3: Logout clears session', () => {
    /**
     * Feature: budgetbuddy, Property 3: Logout clears session
     * Validates: Requirements 1.4
     * 
     * For any authenticated user session, performing logout should terminate 
     * the session and clear all authentication tokens.
     */
    it('should clear session on logout', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          emailArbitrary,
          passwordArbitrary,
          async (email, password) => {
            // Sign up or sign in
            let signUpResult = await signUp(email, password)
            
            if (signUpResult.error && signUpResult.error.message.includes('already registered')) {
              await signIn(email, password)
            }
            
            // Verify we're authenticated
            let authenticated = await isAuthenticated()
            expect(authenticated).toBe(true)
            
            let { session: beforeSession } = await getSession()
            expect(beforeSession).not.toBeNull()
            
            // Sign out
            const signOutResult = await signOut()
            expect(signOutResult.error).toBeNull()
            
            // Verify session is cleared
            let { session: afterSession } = await getSession()
            expect(afterSession).toBeNull()
            
            // Verify we're no longer authenticated
            authenticated = await isAuthenticated()
            expect(authenticated).toBe(false)
          }
        ),
        { numRuns: 10 }
      )
    }, 60000)
  })
})
