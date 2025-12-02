/**
 * Environment variable validation utility
 * Validates required environment variables at application startup
 */

export interface EnvConfig {
  supabaseUrl: string
  supabaseAnonKey: string
  supabaseServiceRoleKey: string
  openaiApiKey: string
}

export class EnvValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'EnvValidationError'
  }
}

/**
 * Validates that all required environment variables are present and non-empty
 * @throws {EnvValidationError} if any required variable is missing or empty
 */
export function validateEnv(): EnvConfig {
  const requiredVars = {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    openaiApiKey: process.env.OPENAI_API_KEY,
  }

  const missing: string[] = []
  const empty: string[] = []

  for (const [key, value] of Object.entries(requiredVars)) {
    if (value === undefined) {
      missing.push(key)
    } else if (value.trim() === '') {
      empty.push(key)
    }
  }

  if (missing.length > 0) {
    throw new EnvValidationError(
      `Missing required environment variables: ${missing.join(', ')}`
    )
  }

  if (empty.length > 0) {
    throw new EnvValidationError(
      `Empty environment variables: ${empty.join(', ')}`
    )
  }

  return requiredVars as EnvConfig
}

/**
 * Validates Supabase URL format
 * @param url - The Supabase URL to validate
 * @returns true if valid, false otherwise
 */
export function isValidSupabaseUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && parsed.hostname.includes('supabase')
  } catch {
    return false
  }
}

/**
 * Validates that a key looks like a valid Supabase key (basic format check)
 * @param key - The key to validate
 * @returns true if it appears valid, false otherwise
 */
export function isValidSupabaseKey(key: string): boolean {
  // Supabase keys are typically long base64-like strings
  return key.length > 20 && /^[A-Za-z0-9_-]+$/.test(key)
}

/**
 * Validates that a key looks like a valid OpenAI API key
 * @param key - The key to validate
 * @returns true if it appears valid, false otherwise
 */
export function isValidOpenAIKey(key: string): boolean {
  // OpenAI keys start with 'sk-' and are followed by alphanumeric characters
  return key.startsWith('sk-') && key.length > 20
}
