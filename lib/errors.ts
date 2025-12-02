/**
 * Centralized error handling utilities
 * Provides consistent error logging and user-friendly error messages
 */

/**
 * Error types for categorization
 */
export enum ErrorType {
  AUTHENTICATION = 'AUTHENTICATION',
  AUTHORIZATION = 'AUTHORIZATION',
  VALIDATION = 'VALIDATION',
  AI_SERVICE = 'AI_SERVICE',
  DATABASE = 'DATABASE',
  NETWORK = 'NETWORK',
  CONFIGURATION = 'CONFIGURATION',
  NOT_FOUND = 'NOT_FOUND',
  UNKNOWN = 'UNKNOWN'
}


/**
 * Application error class with additional context
 */
export class AppError extends Error {
  type: ErrorType
  statusCode: number
  isOperational: boolean
  context?: Record<string, unknown>

  constructor(
    message: string,
    type: ErrorType = ErrorType.UNKNOWN,
    statusCode: number = 500,
    isOperational: boolean = true,
    context?: Record<string, unknown>
  ) {
    super(message)
    this.name = 'AppError'
    this.type = type
    this.statusCode = statusCode
    this.isOperational = isOperational
    this.context = context

    // Maintains proper stack trace for where error was thrown
    Error.captureStackTrace(this, this.constructor)
  }
}

/**
 * Log error with context for debugging
 */
export function logError(error: Error | AppError, context?: Record<string, unknown>): void {
  const timestamp = new Date().toISOString()
  const errorInfo = {
    timestamp,
    name: error.name,
    message: error.message,
    stack: error.stack,
    ...(error instanceof AppError && {
      type: error.type,
      statusCode: error.statusCode,
      isOperational: error.isOperational,
      errorContext: error.context
    }),
    ...context
  }

  // In production, this would send to a logging service (e.g., Sentry, LogRocket)
  console.error('[ERROR]', JSON.stringify(errorInfo, null, 2))
}

/**
 * Get user-friendly error message based on error type
 */
export function getUserFriendlyMessage(error: Error | AppError): string {
  if (error instanceof AppError) {
    switch (error.type) {
      case ErrorType.AUTHENTICATION:
        return error.message || 'Authentication failed. Please log in again.'
      case ErrorType.AUTHORIZATION:
        return error.message || 'You do not have permission to perform this action.'
      case ErrorType.VALIDATION:
        return error.message || 'Invalid input. Please check your data and try again.'
      case ErrorType.NOT_FOUND:
        return error.message || 'The requested resource was not found.'
      case ErrorType.AI_SERVICE:
        return 'AI service is temporarily unavailable. Using default values.'
      case ErrorType.DATABASE:
        return 'Database error occurred. Please try again in a moment.'
      case ErrorType.NETWORK:
        return 'Network error. Please check your connection and try again.'
      case ErrorType.CONFIGURATION:
        return 'Configuration error. Please contact support.'
      default:
        return 'An unexpected error occurred. Please try again.'
    }
  }

  // Generic error
  return error.message || 'An unexpected error occurred. Please try again.'
}

/**
 * Determine error type from error object
 */
export function categorizeError(error: unknown): ErrorType {
  if (error instanceof AppError) {
    return error.type
  }

  const errorMessage = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase()

  if (errorMessage.includes('auth') || errorMessage.includes('token') || errorMessage.includes('session')) {
    return ErrorType.AUTHENTICATION
  }

  if (errorMessage.includes('permission') || errorMessage.includes('forbidden') || errorMessage.includes('unauthorized')) {
    return ErrorType.AUTHORIZATION
  }

  if (errorMessage.includes('validation') || errorMessage.includes('invalid') || errorMessage.includes('required')) {
    return ErrorType.VALIDATION
  }

  if (errorMessage.includes('not found') || errorMessage.includes('does not exist') || errorMessage.includes('missing')) {
    return ErrorType.NOT_FOUND
  }

  if (errorMessage.includes('openai') || errorMessage.includes('ai') || errorMessage.includes('gpt')) {
    return ErrorType.AI_SERVICE
  }

  if (errorMessage.includes('database') || errorMessage.includes('supabase') || errorMessage.includes('query')) {
    return ErrorType.DATABASE
  }

  if (errorMessage.includes('network') || errorMessage.includes('fetch') || errorMessage.includes('timeout')) {
    return ErrorType.NETWORK
  }

  if (errorMessage.includes('environment') || errorMessage.includes('config')) {
    return ErrorType.CONFIGURATION
  }

  return ErrorType.UNKNOWN
}

/**
 * Create standardized API error response
 */
export function createErrorResponse(
  error: Error | AppError,
  context?: Record<string, unknown>
): { error: string; statusCode: number } {
  // Log the error
  logError(error, context)

  // Determine status code
  const statusCode = error instanceof AppError ? error.statusCode : 500

  // Get user-friendly message
  const message = getUserFriendlyMessage(error)

  return {
    error: message,
    statusCode
  }
}

/**
 * Wrap async functions with error handling
 */
export function withErrorHandling<T extends (...args: unknown[]) => Promise<unknown>>(
  fn: T,
  context?: Record<string, unknown>
): T {
  return (async (...args: unknown[]) => {
    try {
      return await fn(...args)
    } catch (error) {
      logError(error instanceof Error ? error : new Error(String(error)), context)
      throw error
    }
  }) as T
}
