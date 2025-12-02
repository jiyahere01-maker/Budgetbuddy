/**
 * API route for transaction logging and retrieval
 * POST /api/transactions - Log financial transactions with emotional context
 * GET /api/transactions - Retrieve transactions with filtering, sorting, and pagination
 */

import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabaseClient'
import { generateInsight } from '@/lib/ai'
import { assessRisk, getCooldownMessage } from '@/lib/riskDetection'
import { TransactionRequest, TransactionApiResponse, MoodEntry, TransactionListResponse } from '@/types'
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
      logError(authError || new Error('User not found'), { route: '/api/transactions', token: 'redacted' })
      throw new AppError(
        'Invalid authentication token',
        ErrorType.AUTHENTICATION,
        401
      )
    }

    // Parse request body
    let body: TransactionRequest
    try {
      body = await request.json() as TransactionRequest
    } catch (parseError) {
      throw new AppError(
        'Invalid JSON in request body',
        ErrorType.VALIDATION,
        400
      )
    }

    const { amount, category, note } = body

    // Validate required fields
    if (amount === undefined || amount === null) {
      throw new AppError(
        'Amount is required',
        ErrorType.VALIDATION,
        400
      )
    }

    if (typeof amount !== 'number') {
      throw new AppError(
        'Amount must be a number',
        ErrorType.VALIDATION,
        400
      )
    }

    // Validate amount is positive
    if (amount <= 0) {
      throw new AppError(
        'Amount must be a positive number',
        ErrorType.VALIDATION,
        400
      )
    }

    if (amount > 1000000) {
      throw new AppError(
        'Amount exceeds maximum allowed value',
        ErrorType.VALIDATION,
        400
      )
    }

    if (!category || typeof category !== 'string') {
      throw new AppError(
        'Category is required',
        ErrorType.VALIDATION,
        400
      )
    }

    if (category.length > 100) {
      throw new AppError(
        'Category name is too long',
        ErrorType.VALIDATION,
        400
      )
    }

    // Check user's most recent mood for high-risk detection
    const { data: recentMoods, error: moodFetchError } = await supabase
      .from('mood_entries')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)

    if (moodFetchError) {
      logError(moodFetchError, {
        route: '/api/transactions',
        operation: 'fetch_recent_moods',
        userId: user.id
      })
      // Continue without mood data rather than failing the transaction
    }

    let cooldownSuggestion: string | undefined
    
    if (recentMoods && recentMoods.length > 0) {
      const latestMood = recentMoods[0] as MoodEntry
      const riskAssessment = assessRisk(latestMood)
      
      // If user is high-risk, generate cooldown suggestion
      if (riskAssessment.shouldSuggestCooldown) {
        cooldownSuggestion = getCooldownMessage(riskAssessment)
      }
    }

    // Analyze transaction context for emotional triggers
    let isImpulse = false
    let emotionTrigger: string | undefined

    if (note && note.trim().length > 0) {
      try {
        // Build context for AI analysis
        const context = `Transaction: ${amount} in ${category}\nNote: ${note}`
        
        // Use generateInsight to analyze emotional context
        const insight = await generateInsight(context)
        
        // Determine if transaction is impulse-driven based on insight
        // If the insight suggests budget reduction or contains warning language, flag as impulse
        const insightText = `${insight.summary} ${insight.nudge}`.toLowerCase()
        const impulseKeywords = ['impulse', 'emotional', 'stress', 'anxious', 'excited', 'bored', 'reduce', 'careful', 'watch']
        isImpulse = impulseKeywords.some(keyword => insightText.includes(keyword))
        
        // Extract emotion trigger from insight summary
        if (isImpulse) {
          emotionTrigger = insight.summary.split('.')[0] // First sentence as trigger
        }
      } catch (aiError) {
        // If AI analysis fails, continue without emotional context
        logError(aiError instanceof Error ? aiError : new Error(String(aiError)), {
          route: '/api/transactions',
          operation: 'analyze_emotional_context'
        })
        // Continue without emotional analysis rather than failing
      }
    }

    // Insert transaction into database
    const { data: transaction, error: dbError } = await supabase
      .from('transactions')
      .insert({
        user_id: user.id,
        amount,
        category,
        note: note || null,
        is_impulse: isImpulse,
        emotion_trigger: emotionTrigger || null,
      })
      .select()
      .single()

    if (dbError) {
      logError(dbError, {
        route: '/api/transactions',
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
      
      if (dbError.message.includes('constraint')) {
        throw new AppError(
          'Data conflict, please refresh and try again',
          ErrorType.DATABASE,
          409
        )
      }
      
      throw new AppError(
        'Failed to save transaction',
        ErrorType.DATABASE,
        500
      )
    }

    // Return success response with optional cooldown suggestion
    return NextResponse.json(
      { 
        data: transaction,
        cooldownSuggestion 
      } as TransactionApiResponse & { cooldownSuggestion?: string },
      { status: 201 }
    )
  } catch (error) {
    const errorResponse = createErrorResponse(
      error instanceof Error ? error : new Error(String(error)),
      { route: '/api/transactions' }
    )
    
    return NextResponse.json(
      { error: errorResponse.error } as TransactionApiResponse,
      { status: errorResponse.statusCode }
    )
  }
}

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
      logError(authError || new Error('User not found'), { route: '/api/transactions GET', token: 'redacted' })
      throw new AppError(
        'Invalid authentication token',
        ErrorType.AUTHENTICATION,
        401
      )
    }

    // Parse and validate query parameters
    const { searchParams } = new URL(request.url)
    
    // Pagination parameters
    const limitParam = searchParams.get('limit')
    const offsetParam = searchParams.get('offset')
    const limit = limitParam ? parseInt(limitParam, 10) : 50
    const offset = offsetParam ? parseInt(offsetParam, 10) : 0

    // Validate pagination parameters
    if (isNaN(limit) || limit < 1 || limit > 100) {
      throw new AppError(
        'Invalid limit parameter: must be between 1 and 100',
        ErrorType.VALIDATION,
        400
      )
    }

    if (isNaN(offset) || offset < 0) {
      throw new AppError(
        'Invalid offset parameter: must be non-negative',
        ErrorType.VALIDATION,
        400
      )
    }

    // Filter parameters
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const category = searchParams.get('category')
    const minAmountParam = searchParams.get('minAmount')
    const maxAmountParam = searchParams.get('maxAmount')
    const search = searchParams.get('search')

    // Validate date parameters
    if (startDate && isNaN(Date.parse(startDate))) {
      throw new AppError(
        'Invalid startDate parameter: must be a valid ISO date',
        ErrorType.VALIDATION,
        400
      )
    }

    if (endDate && isNaN(Date.parse(endDate))) {
      throw new AppError(
        'Invalid endDate parameter: must be a valid ISO date',
        ErrorType.VALIDATION,
        400
      )
    }

    // Validate amount parameters
    const minAmount = minAmountParam ? parseFloat(minAmountParam) : undefined
    const maxAmount = maxAmountParam ? parseFloat(maxAmountParam) : undefined

    if (minAmount !== undefined && (isNaN(minAmount) || minAmount < 0)) {
      throw new AppError(
        'Invalid minAmount parameter: must be a non-negative number',
        ErrorType.VALIDATION,
        400
      )
    }

    if (maxAmount !== undefined && (isNaN(maxAmount) || maxAmount < 0)) {
      throw new AppError(
        'Invalid maxAmount parameter: must be a non-negative number',
        ErrorType.VALIDATION,
        400
      )
    }

    // Sort parameters
    const sortBy = searchParams.get('sortBy') || 'date'
    const sortOrder = searchParams.get('sortOrder') || 'desc'

    // Validate sort parameters
    if (!['date', 'amount', 'category'].includes(sortBy)) {
      throw new AppError(
        'Invalid sortBy parameter: must be date, amount, or category',
        ErrorType.VALIDATION,
        400
      )
    }

    if (!['asc', 'desc'].includes(sortOrder)) {
      throw new AppError(
        'Invalid sortOrder parameter: must be asc or desc',
        ErrorType.VALIDATION,
        400
      )
    }

    // Build Supabase query
    let query = supabase
      .from('transactions')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id)

    // Apply filters
    if (startDate) {
      query = query.gte('created_at', startDate)
    }

    if (endDate) {
      // Add one day to endDate to make it inclusive
      const endDateInclusive = new Date(endDate)
      endDateInclusive.setDate(endDateInclusive.getDate() + 1)
      query = query.lt('created_at', endDateInclusive.toISOString())
    }

    if (category) {
      query = query.eq('category', category)
    }

    if (minAmount !== undefined) {
      query = query.gte('amount', minAmount)
    }

    if (maxAmount !== undefined) {
      query = query.lte('amount', maxAmount)
    }

    if (search) {
      query = query.ilike('note', `%${search}%`)
    }

    // Apply sorting
    const sortColumn = sortBy === 'date' ? 'created_at' : sortBy
    query = query.order(sortColumn, { ascending: sortOrder === 'asc' })

    // Apply pagination
    query = query.range(offset, offset + limit - 1)

    // Execute query
    const { data: transactions, error: dbError, count } = await query

    if (dbError) {
      logError(dbError, {
        route: '/api/transactions GET',
        operation: 'database_query',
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
        'Failed to fetch transactions',
        ErrorType.DATABASE,
        500
      )
    }

    // Return success response
    return NextResponse.json(
      {
        data: {
          transactions: transactions || [],
          total: count || 0
        }
      } as TransactionListResponse,
      { status: 200 }
    )
  } catch (error) {
    const errorResponse = createErrorResponse(
      error instanceof Error ? error : new Error(String(error)),
      { route: '/api/transactions GET' }
    )

    return NextResponse.json(
      { error: errorResponse.error } as TransactionListResponse,
      { status: errorResponse.statusCode }
    )
  }
}
