/**
 * API route for AI coach
 * POST /api/ai/coach - Get personalized financial guidance from AI coach
 */

import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabaseClient'
import { aiCoach } from '@/lib/ai'
import { CoachRequest, CoachApiResponse } from '@/types'
import { AppError, ErrorType, createErrorResponse, logError } from '@/lib/errors'

export async function POST(request: NextRequest) {
  try {
    // Extract authorization header
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(
        'Authentication required',
        ErrorType.AUTHENTICATION,
        401
      )
    }

    const token = authHeader.substring(7) // Remove 'Bearer ' prefix

    // Create Supabase client and verify user
    const supabase = createServerSupabaseClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)

    if (authError || !user) {
      logError(authError || new Error('User not found'), { route: '/api/ai/coach', token: 'redacted' })
      throw new AppError(
        'Invalid authentication token',
        ErrorType.AUTHENTICATION,
        401
      )
    }

    // Parse request body
    let body: CoachRequest
    try {
      body = await request.json() as CoachRequest
    } catch (parseError) {
      throw new AppError(
        'Invalid JSON in request body',
        ErrorType.VALIDATION,
        400
      )
    }

    const { prompt } = body

    // Validate input
    if (!prompt || typeof prompt !== 'string') {
      throw new AppError(
        'Prompt is required',
        ErrorType.VALIDATION,
        400
      )
    }

    if (prompt.trim().length === 0) {
      throw new AppError(
        'Prompt cannot be empty',
        ErrorType.VALIDATION,
        400
      )
    }

    if (prompt.length > 5000) {
      throw new AppError(
        'Prompt is too long (maximum 5000 characters)',
        ErrorType.VALIDATION,
        400
      )
    }

    // Call AI coach service
    let reply: string
    try {
      reply = await aiCoach(prompt)
    } catch (aiError) {
      logError(aiError instanceof Error ? aiError : new Error(String(aiError)), {
        route: '/api/ai/coach',
        operation: 'aiCoach'
      })
      throw new AppError(
        'AI coach service temporarily unavailable',
        ErrorType.AI_SERVICE,
        503
      )
    }

    // Return AI response
    return NextResponse.json(
      { reply } as CoachApiResponse,
      { status: 200 }
    )
  } catch (error) {
    const errorResponse = createErrorResponse(
      error instanceof Error ? error : new Error(String(error)),
      { route: '/api/ai/coach' }
    )
    
    return NextResponse.json(
      { error: errorResponse.error },
      { status: errorResponse.statusCode }
    )
  }
}
