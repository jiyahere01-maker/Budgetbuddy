import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import {
  validateEnv,
  EnvValidationError,
  isValidSupabaseUrl,
  isValidSupabaseKey,
  isValidOpenAIKey,
} from './env'

describe('Environment Validation', () => {
  const originalEnv = process.env

  beforeEach(() => {
    // Reset process.env before each test
    process.env = { ...originalEnv }
  })

  afterEach(() => {
    // Restore original environment
    process.env = originalEnv
  })

  describe('validateEnv', () => {
    it('should throw error when NEXT_PUBLIC_SUPABASE_URL is missing', () => {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-key'
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-key'
      process.env.OPENAI_API_KEY = 'sk-test'

      expect(() => validateEnv()).toThrow(EnvValidationError)
      expect(() => validateEnv()).toThrow(/Missing required environment variables/)
      expect(() => validateEnv()).toThrow(/supabaseUrl/)
    })

    it('should throw error when NEXT_PUBLIC_SUPABASE_ANON_KEY is missing', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-key'
      process.env.OPENAI_API_KEY = 'sk-test'

      expect(() => validateEnv()).toThrow(EnvValidationError)
      expect(() => validateEnv()).toThrow(/supabaseAnonKey/)
    })

    it('should throw error when SUPABASE_SERVICE_ROLE_KEY is missing', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-key'
      delete process.env.SUPABASE_SERVICE_ROLE_KEY
      process.env.OPENAI_API_KEY = 'sk-test'

      expect(() => validateEnv()).toThrow(EnvValidationError)
      expect(() => validateEnv()).toThrow(/supabaseServiceRoleKey/)
    })

    it('should throw error when OPENAI_API_KEY is missing', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-key'
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-key'
      delete process.env.OPENAI_API_KEY

      expect(() => validateEnv()).toThrow(EnvValidationError)
      expect(() => validateEnv()).toThrow(/openaiApiKey/)
    })

    it('should throw error when multiple environment variables are missing', () => {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-key'
      process.env.OPENAI_API_KEY = 'sk-test'

      expect(() => validateEnv()).toThrow(EnvValidationError)
      expect(() => validateEnv()).toThrow(/supabaseUrl/)
      expect(() => validateEnv()).toThrow(/supabaseAnonKey/)
    })

    it('should throw error when environment variable is empty string', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = ''
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-key'
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-key'
      process.env.OPENAI_API_KEY = 'sk-test'

      expect(() => validateEnv()).toThrow(EnvValidationError)
      expect(() => validateEnv()).toThrow(/Empty environment variables/)
    })

    it('should throw error when environment variable is only whitespace', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = '   '
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-key'
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-key'
      process.env.OPENAI_API_KEY = 'sk-test'

      expect(() => validateEnv()).toThrow(EnvValidationError)
      expect(() => validateEnv()).toThrow(/Empty environment variables/)
    })

    it('should return valid config when all environment variables are present', () => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://test.supabase.co'
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key-12345'
      process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-key-12345'
      process.env.OPENAI_API_KEY = 'sk-test-key-12345'

      const config = validateEnv()

      expect(config).toEqual({
        supabaseUrl: 'https://test.supabase.co',
        supabaseAnonKey: 'test-anon-key-12345',
        supabaseServiceRoleKey: 'test-service-key-12345',
        openaiApiKey: 'sk-test-key-12345',
      })
    })
  })

  describe('isValidSupabaseUrl', () => {
    it('should return true for valid Supabase URL', () => {
      expect(isValidSupabaseUrl('https://abc123.supabase.co')).toBe(true)
      expect(isValidSupabaseUrl('https://myproject.supabase.io')).toBe(true)
    })

    it('should return false for non-HTTPS URL', () => {
      expect(isValidSupabaseUrl('http://abc123.supabase.co')).toBe(false)
    })

    it('should return false for URL without supabase in hostname', () => {
      expect(isValidSupabaseUrl('https://example.com')).toBe(false)
    })

    it('should return false for invalid URL format', () => {
      expect(isValidSupabaseUrl('not-a-url')).toBe(false)
      expect(isValidSupabaseUrl('')).toBe(false)
    })
  })

  describe('isValidSupabaseKey', () => {
    it('should return true for valid-looking Supabase key', () => {
      expect(isValidSupabaseKey('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9')).toBe(true)
      expect(isValidSupabaseKey('abcdefghijklmnopqrstuvwxyz123456')).toBe(true)
    })

    it('should return false for short keys', () => {
      expect(isValidSupabaseKey('short')).toBe(false)
      expect(isValidSupabaseKey('12345')).toBe(false)
    })

    it('should return false for keys with invalid characters', () => {
      expect(isValidSupabaseKey('invalid@key#with$special%chars!')).toBe(false)
    })

    it('should return false for empty string', () => {
      expect(isValidSupabaseKey('')).toBe(false)
    })
  })

  describe('isValidOpenAIKey', () => {
    it('should return true for valid OpenAI key format', () => {
      expect(isValidOpenAIKey('sk-1234567890abcdefghijklmnop')).toBe(true)
      expect(isValidOpenAIKey('sk-proj-abcdefghijklmnopqrstuvwxyz')).toBe(true)
    })

    it('should return false for key not starting with sk-', () => {
      expect(isValidOpenAIKey('pk-1234567890abcdefghijklmnop')).toBe(false)
      expect(isValidOpenAIKey('1234567890abcdefghijklmnop')).toBe(false)
    })

    it('should return false for short keys', () => {
      expect(isValidOpenAIKey('sk-short')).toBe(false)
    })

    it('should return false for empty string', () => {
      expect(isValidOpenAIKey('')).toBe(false)
    })
  })
})
