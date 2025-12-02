/**
 * Unit tests for DELETE /api/transactions/delete
 * Tests authentication, validation, authorization, soft delete, and hard delete
 */

import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest'
import { createServerSupabaseClient } from '@/lib/supabaseClient'
import { DELETE } from './route'
import { NextRequest } from 'next/server'

const skipTests = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
                  !process.env.SUPABASE_SERVICE_ROLE_KEY

beforeAll(() => {
  if (skipTests) {
    console.warn('Skipping DELETE /api/transactions/delete tests: Required environment variables not configured')
  }
})

describe('DELETE /api/transactions/delete', () => {
  let testUserId: string
  let testToken: string
  let otherUserId: string
  let otherUserToken: string
  let createdTransactionIds: string[] = []

  beforeEach(async () => {
    if (skipTests) return
    
    const supabase = createServerSupabaseClient()
    
    // Create first test user
    const { data: authData1, error: authError1 } = await supabase.auth.admin.createUser({
      email: `test-delete-${Date.now()}-${Math.random()}@example.com`,
      password: 'testpassword123',
      email_confirm: true
    })

    if (authError1 || !authData1.user) {
      throw new Error('Failed to create first test user')
    }

    testUserId = authData1.user.id
    testToken = authData1.user.id

    // Create second test user for authorization tests
    const { data: authData2, error: authError2 } = await supabase.auth.admin.createUser({
      email: `test-delete-other-${Date.now()}-${Math.random()}@example.com`,
      password: 'testpassword123',
      email_confirm: true
    })

    if (authError2 || !authData2.user) {
      throw new Error('Failed to create second test user')
    }

    otherUserId = authData2.user.id
    otherUserToken = authData2.user.id
  })

  afterEach(async () => {
    if (skipTests) return
    
    const supabase = createServerSupabaseClient()
    
    if (createdTransactionIds.length > 0) {
      await supabase
        .from('transactions')
        .delete()
        .in('id', createdTransactionIds)
    }

    if (testUserId) {
      await supabase.auth.admin.deleteUser(testUserId)
    }

    if (otherUserId) {
      await supabase.auth.admin.deleteUser(otherUserId)
    }

    createdTransactionIds = []
  })

  it('should return 401 for unauthenticated requests', async () => {
    if (skipTests) return
    
    const request = new NextRequest('http://localhost:3000/api/transactions/delete', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        id: '123e4567-e89b-12d3-a456-426614174000'
      })
    })

    const response = await DELETE(request)
    const data = await response.json()

    expect(response.status).toBe(401)
    expect(data.error).toBeDefined()
    expect(data.error).toContain('Authentication required')
  })

  it('should return 400 for invalid transaction ID format', async () => {
    if (skipTests) return
    
    const request = new NextRequest('http://localhost:3000/api/transactions/delete', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        id: 'invalid-id'
      })
    })

    const response = await DELETE(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBeDefined()
    expect(data.error).toContain('Invalid transaction ID format')
  })

  it('should return 400 for missing transaction ID', async () => {
    if (skipTests) return
    
    const request = new NextRequest('http://localhost:3000/api/transactions/delete', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({})
    })

    const response = await DELETE(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBeDefined()
    expect(data.error).toContain('Transaction ID is required')
  })

  it('should return 403 when deleting another user\'s transaction', async () => {
    if (skipTests) return
    
    const supabase = createServerSupabaseClient()

    // Create transaction for first user
    const { data: transaction, error: createError } = await supabase
      .from('transactions')
      .insert({
        user_id: testUserId,
        amount: 100,
        category: 'groceries'
      })
      .select()
      .single()

    if (createError || !transaction) {
      throw new Error('Failed to create test transaction')
    }

    createdTransactionIds.push(transaction.id!)

    // Try to delete with second user's token
    const request = new NextRequest('http://localhost:3000/api/transactions/delete', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${otherUserToken}`
      },
      body: JSON.stringify({
        id: transaction.id
      })
    })

    const response = await DELETE(request)
    const data = await response.json()

    expect(response.status).toBe(403)
    expect(data.error).toBeDefined()
    expect(data.error).toContain('You do not have permission to delete this transaction')
  })

  it('should return 404 for non-existent transaction', async () => {
    if (skipTests) return
    
    const nonExistentId = '123e4567-e89b-12d3-a456-426614174000'

    const request = new NextRequest('http://localhost:3000/api/transactions/delete', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        id: nonExistentId
      })
    })

    const response = await DELETE(request)
    const data = await response.json()

    expect(response.status).toBe(404)
    expect(data.error).toBeDefined()
    expect(data.error).toContain('Transaction not found')
  })

  it('should soft delete transaction by default (sets deleted_at)', async () => {
    if (skipTests) return
    
    const supabase = createServerSupabaseClient()

    // Create transaction
    const { data: transaction, error: createError } = await supabase
      .from('transactions')
      .insert({
        user_id: testUserId,
        amount: 100,
        category: 'groceries',
        note: 'Test transaction'
      })
      .select()
      .single()

    if (createError || !transaction) {
      throw new Error('Failed to create test transaction')
    }

    createdTransactionIds.push(transaction.id!)

    // Soft delete (default behavior)
    const request = new NextRequest('http://localhost:3000/api/transactions/delete', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        id: transaction.id
      })
    })

    const response = await DELETE(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data).toBeDefined()
    expect(data.data.success).toBe(true)

    // Verify transaction still exists but has deleted_at set
    const { data: deletedTransaction, error: queryError } = await supabase
      .from('transactions')
      .select('*')
      .eq('id', transaction.id)
      .single()

    expect(queryError).toBeNull()
    expect(deletedTransaction).toBeDefined()
    expect(deletedTransaction!.deleted_at).toBeDefined()
    expect(deletedTransaction!.deleted_at).not.toBeNull()

    // Verify it doesn't appear in standard queries (with deleted_at IS NULL filter)
    const { data: standardQuery } = await supabase
      .from('transactions')
      .select('*')
      .eq('id', transaction.id)
      .is('deleted_at', null)
      .single()

    expect(standardQuery).toBeNull()
  })

  it('should soft delete transaction when hard flag is false', async () => {
    if (skipTests) return
    
    const supabase = createServerSupabaseClient()

    // Create transaction
    const { data: transaction, error: createError } = await supabase
      .from('transactions')
      .insert({
        user_id: testUserId,
        amount: 100,
        category: 'groceries'
      })
      .select()
      .single()

    if (createError || !transaction) {
      throw new Error('Failed to create test transaction')
    }

    createdTransactionIds.push(transaction.id!)

    // Soft delete explicitly
    const request = new NextRequest('http://localhost:3000/api/transactions/delete', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        id: transaction.id,
        hard: false
      })
    })

    const response = await DELETE(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data.success).toBe(true)

    // Verify transaction still exists with deleted_at
    const { data: deletedTransaction } = await supabase
      .from('transactions')
      .select('*')
      .eq('id', transaction.id)
      .single()

    expect(deletedTransaction).toBeDefined()
    expect(deletedTransaction!.deleted_at).not.toBeNull()
  })

  it('should hard delete transaction when hard flag is true (removes record)', async () => {
    if (skipTests) return
    
    const supabase = createServerSupabaseClient()

    // Create transaction
    const { data: transaction, error: createError } = await supabase
      .from('transactions')
      .insert({
        user_id: testUserId,
        amount: 100,
        category: 'groceries'
      })
      .select()
      .single()

    if (createError || !transaction) {
      throw new Error('Failed to create test transaction')
    }

    const transactionId = transaction.id!
    createdTransactionIds.push(transactionId)

    // Hard delete
    const request = new NextRequest('http://localhost:3000/api/transactions/delete', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        id: transactionId,
        hard: true
      })
    })

    const response = await DELETE(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data.success).toBe(true)

    // Verify transaction no longer exists at all
    const { data: deletedTransaction, error: queryError } = await supabase
      .from('transactions')
      .select('*')
      .eq('id', transactionId)
      .single()

    expect(queryError).toBeDefined()
    expect(queryError?.code).toBe('PGRST116') // No rows returned
    expect(deletedTransaction).toBeNull()

    // Remove from cleanup list since it's already deleted
    createdTransactionIds = createdTransactionIds.filter(id => id !== transactionId)
  })

  it('should return success for valid soft delete request', async () => {
    if (skipTests) return
    
    const supabase = createServerSupabaseClient()

    // Create transaction
    const { data: transaction, error: createError } = await supabase
      .from('transactions')
      .insert({
        user_id: testUserId,
        amount: 50.25,
        category: 'dining',
        note: 'Lunch'
      })
      .select()
      .single()

    if (createError || !transaction) {
      throw new Error('Failed to create test transaction')
    }

    createdTransactionIds.push(transaction.id!)

    const request = new NextRequest('http://localhost:3000/api/transactions/delete', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        id: transaction.id
      })
    })

    const response = await DELETE(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data).toBeDefined()
    expect(data.data.success).toBe(true)
    expect(data.error).toBeUndefined()
  })
})
