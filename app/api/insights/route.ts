/**
 * API route for insights generation
 * GET /api/insights - Generate AI insights from mood and spending patterns
 */

import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabaseClient'
import { generateInsight } from '@/lib/ai'
import { InsightApiResponse, MoodEntry, Transaction } from '@/types'
import { AppError, ErrorType, createErrorResponse, logError } from '@/lib/errors'

export async function GET(request: NextRequest) {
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
      logError(authError || new Error('User not found'), { route: '/api/insights', token: 'redacted' })
      throw new AppError(
        'Invalid authentication token',
        ErrorType.AUTHENTICATION,
        401
      )
    }

    // Fetch recent mood entries (last 200)
    const { data: moodEntries, error: moodError } = await supabase
      .from('mood_entries')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(200)

    if (moodError) {
      logError(moodError, {
        route: '/api/insights',
        operation: 'fetch_mood_entries',
        userId: user.id
      })
      throw new AppError(
        'Failed to fetch mood entries',
        ErrorType.DATABASE,
        500
      )
    }

    // Fetch recent transactions (last 500)
    const { data: transactions, error: transactionError } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(500)

    if (transactionError) {
      logError(transactionError, {
        route: '/api/insights',
        operation: 'fetch_transactions',
        userId: user.id
      })
      throw new AppError(
        'Failed to fetch transactions',
        ErrorType.DATABASE,
        500
      )
    }

    // Check if user has enough data for insights
    if (!moodEntries || moodEntries.length === 0) {
      throw new AppError(
        'Not enough mood data to generate insights. Please log some moods first.',
        ErrorType.VALIDATION,
        400
      )
    }

    if (!transactions || transactions.length === 0) {
      throw new AppError(
        'Not enough transaction data to generate insights. Please log some transactions first.',
        ErrorType.VALIDATION,
        400
      )
    }

    // Build combined context for AI analysis
    const moodContext = (moodEntries as MoodEntry[])
      .map(m => `[${m.created_at}] Mood: ${m.mood_label} (score: ${m.mood_score}) - ${m.note || 'No note'}`)
      .join('\n')

    const transactionContext = (transactions as Transaction[])
      .map(t => `[${t.created_at}] ${t.amount} - ${t.category} ${t.is_impulse ? '(IMPULSE)' : ''} - ${t.note || 'No note'}`)
      .join('\n')

    const combinedContext = `Recent Mood Entries:\n${moodContext}\n\nRecent Transactions:\n${transactionContext}`

    // Generate insight using AI
    let insightData
    try {
      insightData = await generateInsight(combinedContext)
    } catch (aiError) {
      logError(aiError instanceof Error ? aiError : new Error(String(aiError)), {
        route: '/api/insights',
        operation: 'generateInsight'
      })
      throw new AppError(
        'AI insight generation service temporarily unavailable',
        ErrorType.AI_SERVICE,
        503
      )
    }

    // Persist insight to database
    const { data: insight, error: dbError } = await supabase
      .from('insights')
      .insert({
        user_id: user.id,
        insight_json: insightData,
      })
      .select()
      .single()

    if (dbError) {
      logError(dbError, {
        route: '/api/insights',
        operation: 'database_insert',
        userId: user.id
      })
      
      if (dbError.message.includes('timeout')) {
        throw new AppError(
          'Request timed out, please try again',
          ErrorType.DATABASE,
          504
        )
      }
      
      throw new AppError(
        'Failed to save insight',
        ErrorType.DATABASE,
        500
      )
    }

    // Return success response
    return NextResponse.json(
      { data: insight } as InsightApiResponse,
      { status: 200 }
    )
  } catch (error) {
    const errorResponse = createErrorResponse(
      error instanceof Error ? error : new Error(String(error)),
      { route: '/api/insights' }
    )
    
    return NextResponse.json(
      { error: errorResponse.error } as InsightApiResponse,
      { status: errorResponse.statusCode }
    )
  }
}
