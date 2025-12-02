/**
 * API route for deleting transactions
 * DELETE /api/transactions/delete - Delete transaction (soft or hard delete)
 */

import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabaseClient'
import { TransactionDeleteRequest } from '@/types'
import { AppError, ErrorType, createErrorResponse, logError } from '@/lib/errors'

export async function DELETE(request: NextRequest) {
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
      logError(authError || new Error('User not found'), { route: '/api/transactions/delete', token: 'redacted' })
      throw new AppError(
        'Invalid authentication token',
        ErrorType.AUTHENTICATION,
        401
      )
    }

    // Parse request body
    let body: TransactionDeleteRequest
    try {
      body = await request.json() as TransactionDeleteRequest
    } catch (parseError) {
      throw new AppError(
        'Invalid JSON in request body',
        ErrorType.VALIDATION,
        400
      )
    }

    const { id, hard = false } = body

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
            'You do not have permission to delete this transaction',
            ErrorType.AUTHENTICATION,
            403
          )
        } else {
          // Transaction doesn't exist
          throw new AppError(
            'Transaction not found',
            ErrorType.VALIDATION,
            404
          )
        }
      }

      logError(fetchError || new Error('Transaction not found'), {
        route: '/api/transactions/delete',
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

    // Delete transaction from database
    const { error: deleteError } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (deleteError) {
      logError(deleteError, {
        route: '/api/transactions/delete',
        operation: 'delete_transaction',
        transactionId: id,
        userId: user.id
      })

      throw new AppError(
        'Failed to delete transaction',
        ErrorType.DATABASE,
        500
      )
    }

    // Return success confirmation
    return NextResponse.json(
      { data: { success: true } },
      { status: 200 }
    )
  } catch (error) {
    const errorResponse = createErrorResponse(
      error instanceof Error ? error : new Error(String(error)),
      { route: '/api/transactions/delete' }
    )

    return NextResponse.json(
      { error: errorResponse.error },
      { status: errorResponse.statusCode }
    )
  }
}
