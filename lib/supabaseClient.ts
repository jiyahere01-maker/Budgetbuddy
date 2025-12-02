/**
 * Supabase client configuration
 * Provides configured Supabase clients for different contexts
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js'

/**
 * Creates a Supabase client for server-side operations with service role key
 * This client bypasses Row Level Security and should only be used in API routes
 */
export function createServerSupabaseClient(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Missing Supabase environment variables for server client')
  }

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

/**
 * Creates a Supabase client for client-side operations with anon key
 * This client respects Row Level Security policies
 */
export function createClientSupabaseClient(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables for client')
  }

  return createClient(supabaseUrl, supabaseAnonKey)
}

/**
 * Database types for TypeScript
 */
export type MoodEntry = {
  id?: string
  user_id?: string
  mood_label: string
  mood_score: number
  note?: string
  created_at?: string
}

export type Transaction = {
  id?: string
  user_id?: string
  amount: number
  category?: string
  note?: string
  is_impulse?: boolean
  emotion_trigger?: string
  created_at?: string
}

export type Insight = {
  id?: string
  user_id?: string
  insight_json: {
    title: string
    summary: string
    nudge: string
    changes: Array<{
      category: string
      changePercent: number
    }>
  }
  created_at?: string
}

/**
 * Authentication helper functions
 */

/**
 * Sign up a new user with email and password
 * @param email - User's email address
 * @param password - User's password
 * @returns User data and session if successful, error otherwise
 */
export async function signUp(email: string, password: string) {
  try {
    const supabase = createClientSupabaseClient()
    
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    })

    if (error) {
      return { data: null, error }
    }

    return { data, error: null }
  } catch (err) {
    // Handle client creation errors
    return { 
      data: null, 
      error: { 
        message: err instanceof Error ? err.message : 'Failed to initialize authentication',
        name: 'AuthError',
        status: 500
      } as any
    }
  }
}

/**
 * Sign in an existing user with email and password
 * @param email - User's email address
 * @param password - User's password
 * @returns User data and session if successful, error otherwise
 */
export async function signIn(email: string, password: string) {
  try {
    const supabase = createClientSupabaseClient()
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      return { data: null, error }
    }

    return { data, error: null }
  } catch (err) {
    // Handle client creation errors
    return { 
      data: null, 
      error: { 
        message: err instanceof Error ? err.message : 'Failed to initialize authentication',
        name: 'AuthError',
        status: 500
      } as any
    }
  }
}

/**
 * Sign out the current user
 * @returns Error if sign out fails, null otherwise
 */
export async function signOut() {
  const supabase = createClientSupabaseClient()
  
  const { error } = await supabase.auth.signOut()

  return { error }
}

/**
 * Get the current user session
 * @returns Current session if user is authenticated, null otherwise
 */
export async function getSession() {
  const supabase = createClientSupabaseClient()
  
  const { data, error } = await supabase.auth.getSession()

  if (error) {
    return { session: null, error }
  }

  return { session: data.session, error: null }
}

/**
 * Get the current authenticated user
 * @returns Current user if authenticated, null otherwise
 */
export async function getCurrentUser() {
  const supabase = createClientSupabaseClient()
  
  const { data, error } = await supabase.auth.getUser()

  if (error) {
    return { user: null, error }
  }

  return { user: data.user, error: null }
}

/**
 * Check if a user is authenticated
 * @returns true if user has a valid session, false otherwise
 */
export async function isAuthenticated(): Promise<boolean> {
  const { session } = await getSession()
  return session !== null
}
