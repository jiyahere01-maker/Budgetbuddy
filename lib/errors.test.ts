/**
 * Unit tests for error handling utilities
 * Tests error categorization, logging, and user-friendly messages
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  AppError,
  ErrorType,
  logError,
  getUserFriendlyMessage,
  categorizeError,
  createErrorResponse,
  withErrorHandling
} from './errors'

describe('AppError', () => {
  it('should create an AppError with all properties', () => {
    const error = new AppError(
      'Test error',
      ErrorType.VALIDATION,
      400,
      true,
      { field: 'test' }
    )

    expect(error.message).toBe('Test error')
    expect(error.type).toBe(ErrorType.VALIDATION)
    expect(error.statusCode).toBe(400)
    expect(error.isOperational).toBe(true)
    expect(error.context).toEqual({ field: 'test' })
    expect(error.name).toBe('AppError')
  })

  it('should use default values when not provided', () => {
    const error = new AppError('Test error')

    expect(error.type).toBe(ErrorType.UNKNOWN)
    expect(error.statusCode).toBe(500)
    expect(error.isOperational).toBe(true)
    expect(error.context).toBeUndefined()
  })
})

describe('categorizeError', () => {
  it('should categorize authentication errors', () => {
    const error = new Error('Invalid auth token')
    expect(categorizeError(error)).toBe(ErrorType.AUTHENTICATION)
  })

  it('should categorize validation errors', () => {
    const error = new Error('Invalid input provided')
    expect(categorizeError(error)).toBe(ErrorType.VALIDATION)
  })

  it('should categorize AI service errors', () => {
    const error = new Error('OpenAI API failed')
    expect(categorizeError(error)).toBe(ErrorType.AI_SERVICE)
  })

  it('should categorize database errors', () => {
    const error = new Error('Supabase query failed')
    expect(categorizeError(error)).toBe(ErrorType.DATABASE)
  })

  it('should categorize network errors', () => {
    const error = new Error('Network timeout occurred')
    expect(categorizeError(error)).toBe(ErrorType.NETWORK)
  })

  it('should categorize configuration errors', () => {
    const error = new Error('Environment variable missing')
    expect(categorizeError(error)).toBe(ErrorType.CONFIGURATION)
  })

  it('should return UNKNOWN for unrecognized errors', () => {
    const error = new Error('Something random happened')
    expect(categorizeError(error)).toBe(ErrorType.UNKNOWN)
  })

  it('should handle AppError instances', () => {
    const error = new AppError('Test', ErrorType.VALIDATION)
    expect(categorizeError(error)).toBe(ErrorType.VALIDATION)
  })
})

describe('getUserFriendlyMessage', () => {
  it('should return authentication error message', () => {
    const error = new AppError('Auth failed', ErrorType.AUTHENTICATION, 401)
    const message = getUserFriendlyMessage(error)
    expect(message).toBe('Auth failed')
  })

  it('should return validation error message', () => {
    const error = new AppError('Invalid data', ErrorType.VALIDATION, 400)
    const message = getUserFriendlyMessage(error)
    expect(message).toBe('Invalid data')
  })

  it('should return AI service error message', () => {
    const error = new AppError('AI failed', ErrorType.AI_SERVICE, 503)
    const message = getUserFriendlyMessage(error)
    expect(message).toBe('AI service is temporarily unavailable. Using default values.')
  })

  it('should return database error message', () => {
    const error = new AppError('DB failed', ErrorType.DATABASE, 500)
    const message = getUserFriendlyMessage(error)
    expect(message).toBe('Database error occurred. Please try again in a moment.')
  })

  it('should return network error message', () => {
    const error = new AppError('Network failed', ErrorType.NETWORK, 503)
    const message = getUserFriendlyMessage(error)
    expect(message).toBe('Network error. Please check your connection and try again.')
  })

  it('should return configuration error message', () => {
    const error = new AppError('Config failed', ErrorType.CONFIGURATION, 500)
    const message = getUserFriendlyMessage(error)
    expect(message).toBe('Configuration error. Please contact support.')
  })

  it('should return generic message for unknown errors', () => {
    const error = new AppError('Unknown', ErrorType.UNKNOWN, 500)
    const message = getUserFriendlyMessage(error)
    expect(message).toBe('Unknown')
  })

  it('should handle regular Error instances', () => {
    const error = new Error('Regular error')
    const message = getUserFriendlyMessage(error)
    expect(message).toBe('Regular error')
  })
})

describe('logError', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('should log error with context', () => {
    const error = new Error('Test error')
    const context = { userId: '123' }
    
    logError(error, context)
    
    expect(console.error).toHaveBeenCalled()
  })

  it('should log AppError with additional properties', () => {
    const error = new AppError('Test', ErrorType.VALIDATION, 400)
    
    logError(error)
    
    expect(console.error).toHaveBeenCalled()
  })
})

describe('createErrorResponse', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('should create error response with correct status code', () => {
    const error = new AppError('Test error', ErrorType.VALIDATION, 400)
    const response = createErrorResponse(error)
    
    expect(response.statusCode).toBe(400)
    expect(response.error).toBe('Test error')
  })

  it('should default to 500 for regular errors', () => {
    const error = new Error('Regular error')
    const response = createErrorResponse(error)
    
    expect(response.statusCode).toBe(500)
    expect(response.error).toBe('Regular error')
  })

  it('should log the error', () => {
    const error = new Error('Test')
    createErrorResponse(error, { route: '/test' })
    
    expect(console.error).toHaveBeenCalled()
  })
})

describe('withErrorHandling', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('should execute function successfully', async () => {
    const fn = vi.fn().mockResolvedValue('success')
    const wrapped = withErrorHandling(fn)
    
    const result = await wrapped()
    
    expect(result).toBe('success')
    expect(fn).toHaveBeenCalled()
  })

  it('should log errors and rethrow', async () => {
    const error = new Error('Test error')
    const fn = vi.fn().mockRejectedValue(error)
    const wrapped = withErrorHandling(fn, { context: 'test' })
    
    await expect(wrapped()).rejects.toThrow('Test error')
    expect(console.error).toHaveBeenCalled()
  })

  it('should handle non-Error rejections', async () => {
    const fn = vi.fn().mockRejectedValue('string error')
    const wrapped = withErrorHandling(fn)
    
    await expect(wrapped()).rejects.toBe('string error')
    expect(console.error).toHaveBeenCalled()
  })
})
