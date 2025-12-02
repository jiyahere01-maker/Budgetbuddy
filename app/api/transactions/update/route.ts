/**
 * API route for updating transactions
 * PUT /api/transactions/update - Update existing transaction fields
 */

import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabaseClient'
import { TransactionUpdateRequest, TransactionApiResponse } from '@/types'
import { AppError, ErrorType, createErrorResponse, logError } from '@/lib/errors'

export async function PUT(request: NextRequest) {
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
      logError(authError || new Error('User not found'), { route: '/api/transactions/update', token: 'redacted' })
      throw new AppError(
        'Invalid authentication token',
        ErrorType.AUTHENTICATION,
        401
      )
    }

    // Parse request body
    let body: TransactionUpdateRequest
    try {
      body = await request.json() as TransactionUpdateRequest
    } catch (parseError) {
      throw new AppError(
        'Invalid JSON in request body',
        ErrorType.VALIDATION,
        400
      )
    }

    const { id, amount, category, note } = body

    // Validate transaction ID is required
    if (!id || typeof id !== 'string') {
      throw new AppError(
        'Transaction ID is required',
        ErrorType.VALIDATION,
        400
      )
    }

    // Validate transaction ID is UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(id)) {
      throw new AppError(
        'Invalid transaction ID format',
        ErrorType.VALIDATION,
        400
      )
    }

    // Validate at least one field to update
    if (amount === undefined && category === undefined && note === undefined) {
      throw new AppError(
        'At least one field to update is required',
        ErrorType.VALIDATION,
        400
      )
    }

    // Validate amount if provided
    if (amount !== undefined) {
      if (typeof amount !== 'number') {
        throw new AppError(
          'Amount must be a number',
          ErrorType.VALIDATION,
          400
        )
      }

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
    }

    // Validate category if provided
    if (category !== undefined) {
      if (typeof category !== 'string') {
        throw new AppError(
          'Category must be a string',
          ErrorType.VALIDATION,
          400
        )
      }

      if (category.length === 0) {
        throw new AppError(
          'Category cannot be empty',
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
    }

    // Verify transaction exists and belongs to authenticated user
    const { data: existingTransaction, error: fetchError } = await supabase
      .from('transactions')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (fetchError || !existingTransaction) {
      if (fetchError?.code === 'PGRST116') {
        // No rows returned - either doesn't exist or belongs to another user
        // Check if transaction exists at all
        const { data: anyTransaction } = await supabase
          .from('transactions')
          .select('id')
          .eq('id', id)
          .single()

        if (anyTransaction) {
          // Transaction exists but belongs to another user
          throw new AppError(
            'You do not have permission to modify this transaction',
            ErrorType.AUTHORIZATION,
            403
          )
        } else {
          // Transaction doesn't exist
          throw new AppError(
            'Transaction not found',
            ErrorType.NOT_FOUND,
            404
          )
        }
      }

      logError(fetchError || new Error('Transaction not found'), {
        route: '/api/transactions/update',
        operation: 'fetch_transaction',
        transactionId: id,
        userId: user.id
      })

      throw new AppError(
        'Failed to fetch transaction',
        ErrorType.DATABASE,
        500
      )
    }

    // Build update object with only provided fields
    const updateData: Partial<TransactionUpdateRequest> = {}
    if (amount !== undefined) updateData.amount = amount
    if (category !== undefined) updateData.category = category
    if (note !== undefined) updateData.note = note

    // Update transaction in database
    const { data: updatedTransaction, error: updateError } = await supabase
      .from('transactions')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (updateError) {
      logError(updateError, {
        route: '/api/transactions/update',
        operation: 'database_update',
        transactionId: id,
        userId: user.id
      })

      // Check for specific database errors
      if (updateError.message.includes('timeout')) {
        throw new AppError(
          'Request timed out, please try again',
          ErrorType.DATABASE,
          504
        )
      }

      if (updateError.message.includes('constraint')) {
        throw new AppError(
          'Data conflict, please refresh and try again',
          ErrorType.DATABASE,
          409
        )
      }

      throw new AppError(
        'Failed to update transaction',
        ErrorType.DATABASE,
        500
      )
    }

    // Return success response
    return NextResponse.json(
      { data: updatedTransaction } as TransactionApiResponse,
      { status: 200 }
    )
  } catch (error) {
    const errorResponse = createErrorResponse(
      error instanceof Error ? error : new Error(String(error)),
      { route: '/api/transactions/update' }
    )

    return NextResponse.json(
      { error: errorResponse.error } as TransactionApiResponse,
      { status: errorResponse.statusCode }
    )
  }
}
