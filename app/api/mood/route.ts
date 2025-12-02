/**
 * API route for mood logging
 * POST /api/mood - Log user's emotional state with AI classification
 */

import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabaseClient'
import { classifyMood } from '@/lib/ai'
import { assessRisk } from '@/lib/riskDetection'
import { MoodRequest, MoodApiResponse } from '@/types'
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
      logError(authError || new Error('User not found'), { route: '/api/mood', token: 'redacted' })
      throw new AppError(
        'Invalid authentication token',
        ErrorType.AUTHENTICATION,
        401
      )
    }

    // Parse request body
    let body: MoodRequest
    try {
      body = await request.json() as MoodRequest
    } catch (parseError) {
      throw new AppError(
        'Invalid JSON in request body',
        ErrorType.VALIDATION,
        400
      )
    }

    const { text } = body

    // Validate input
    if (!text || typeof text !== 'string') {
      throw new AppError(
        'Text input is required',
        ErrorType.VALIDATION,
        400
      )
    }

    if (text.trim().length === 0) {
      throw new AppError(
        'Text input cannot be empty',
        ErrorType.VALIDATION,
        400
      )
    }

    if (text.length > 5000) {
      throw new AppError(
        'Text input is too long (maximum 5000 characters)',
        ErrorType.VALIDATION,
        400
      )
    }

    // Classify mood using AI
    let classification
    try {
      classification = await classifyMood(text)
    } catch (aiError) {
      logError(aiError instanceof Error ? aiError : new Error(String(aiError)), {
        route: '/api/mood',
        operation: 'classifyMood'
      })
      throw new AppError(
        'AI classification service temporarily unavailable',
        ErrorType.AI_SERVICE,
        503
      )
    }

    // Insert mood entry into database
    const { data: moodEntry, error: dbError } = await supabase
      .from('mood_entries')
      .insert({
        user_id: user.id,
        mood_label: classification.mood_label,
        mood_score: classification.mood_score,
        note: text,
      })
      .select()
      .single()

    if (dbError) {
      logError(dbError, {
        route: '/api/mood',
        operation: 'database_insert',
        userId: user.id
      })
      
      // Check for specific database errors
      if (dbError.message.includes('timeout')) {
        throw new AppError(
          'Request timed out, please try again',
          ErrorType.DATABASE,
          504
        )
      }
      
      throw new AppError(
        'Failed to save mood entry',
        ErrorType.DATABASE,
        500
      )
    }

    // Assess risk for high-risk mood detection
    const riskAssessment = assessRisk(moodEntry)

    // Return success response with risk assessment
    return NextResponse.json(
      { 
        data: moodEntry,
        riskAssessment 
      } as MoodApiResponse & { riskAssessment: typeof riskAssessment },
      { status: 201 }
    )
  } catch (error) {
    const errorResponse = createErrorResponse(
      error instanceof Error ? error : new Error(String(error)),
      { route: '/api/mood' }
    )
    
    return NextResponse.json(
      { error: errorResponse.error } as MoodApiResponse,
      { status: errorResponse.statusCode }
    )
  }
}
