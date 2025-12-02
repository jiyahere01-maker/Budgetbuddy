/**
 * Unit tests for PUT /api/transactions/update
 * Tests authentication, validation, authorization, and error handling
 */

import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest'
import { createServerSupabaseClient } from '@/lib/supabaseClient'
import { PUT } from './route'
import { NextRequest } from 'next/server'

const skipTests = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                  !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
                  !process.env.SUPABASE_SERVICE_ROLE_KEY

beforeAll(() => {
  if (skipTests) {
    console.warn('Skipping PUT /api/transactions/update tests: Required environment variables not configured')
  }
})

describe('PUT /api/transactions/update', () => {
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
      email: `test-update-${Date.now()}-${Math.random()}@example.com`,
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
      email: `test-update-other-${Date.now()}-${Math.random()}@example.com`,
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
    
    const request = new NextRequest('http://localhost:3000/api/transactions/update', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        id: '123e4567-e89b-12d3-a456-426614174000',
        amount: 100
      })
    })

    const response = await PUT(request)
    const data = await response.json()

    expect(response.status).toBe(401)
    expect(data.error).toBeDefined()
    expect(data.error).toContain('Authentication required')
  })

  it('should return 400 for invalid transaction ID format', async () => {
    if (skipTests) return
    
    const request = new NextRequest('http://localhost:3000/api/transactions/update', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        id: 'invalid-id',
        amount: 100
      })
    })

    const response = await PUT(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBeDefined()
    expect(data.error).toContain('Invalid transaction ID format')
  })

  it('should return 400 for missing transaction ID', async () => {
    if (skipTests) return
    
    const request = new NextRequest('http://localhost:3000/api/transactions/update', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        amount: 100
      })
    })

    const response = await PUT(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBeDefined()
    expect(data.error).toContain('Transaction ID is required')
  })

  it('should return 400 when no fields to update are provided', async () => {
    if (skipTests) return
    
    const request = new NextRequest('http://localhost:3000/api/transactions/update', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        id: '123e4567-e89b-12d3-a456-426614174000'
      })
    })

    const response = await PUT(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBeDefined()
    expect(data.error).toContain('At least one field to update is required')
  })

  it('should return 400 for invalid amount (negative)', async () => {
    if (skipTests) return
    
    const request = new NextRequest('http://localhost:3000/api/transactions/update', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        id: '123e4567-e89b-12d3-a456-426614174000',
        amount: -50
      })
    })

    const response = await PUT(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBeDefined()
    expect(data.error).toContain('Amount must be a positive number')
  })

  it('should return 400 for invalid amount (zero)', async () => {
    if (skipTests) return
    
    const request = new NextRequest('http://localhost:3000/api/transactions/update', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        id: '123e4567-e89b-12d3-a456-426614174000',
        amount: 0
      })
    })

    const response = await PUT(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBeDefined()
    expect(data.error).toContain('Amount must be a positive number')
  })

  it('should return 400 for invalid amount (not a number)', async () => {
    if (skipTests) return
    
    const request = new NextRequest('http://localhost:3000/api/transactions/update', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        id: '123e4567-e89b-12d3-a456-426614174000',
        amount: 'not-a-number'
      })
    })

    const response = await PUT(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBeDefined()
    expect(data.error).toContain('Amount must be a number')
  })

  it('should return 403 when updating another user\'s transaction', async () => {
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

    // Try to update with second user's token
    const request = new NextRequest('http://localhost:3000/api/transactions/update', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${otherUserToken}`
      },
      body: JSON.stringify({
        id: transaction.id,
        amount: 200
      })
    })

    const response = await PUT(request)
    const data = await response.json()

    expect(response.status).toBe(403)
    expect(data.error).toBeDefined()
    expect(data.error).toContain('You do not have permission to modify this transaction')
  })

  it('should return 404 for non-existent transaction', async () => {
    if (skipTests) return
    
    const nonExistentId = '123e4567-e89b-12d3-a456-426614174000'

    const request = new NextRequest('http://localhost:3000/api/transactions/update', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        id: nonExistentId,
        amount: 200
      })
    })

    const response = await PUT(request)
    const data = await response.json()

    expect(response.status).toBe(404)
    expect(data.error).toBeDefined()
    expect(data.error).toContain('Transaction not found')
  })

  it('should successfully update transaction amount', async () => {
    if (skipTests) return
    
    const supabase = createServerSupabaseClient()

    // Create transaction
    const { data: transaction, error: createError } = await supabase
      .from('transactions')
      .insert({
        user_id: testUserId,
        amount: 100,
        category: 'groceries',
        note: 'Original note'
      })
      .select()
      .single()

    if (createError || !transaction) {
      throw new Error('Failed to create test transaction')
    }

    createdTransactionIds.push(transaction.id!)

    // Update amount
    const request = new NextRequest('http://localhost:3000/api/transactions/update', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        id: transaction.id,
        amount: 250.50
      })
    })

    const response = await PUT(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data).toBeDefined()
    expect(data.data.amount).toBe(250.50)
    expect(data.data.category).toBe('groceries')
    expect(data.data.note).toBe('Original note')
  })

  it('should successfully update transaction category', async () => {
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

    // Update category
    const request = new NextRequest('http://localhost:3000/api/transactions/update', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        id: transaction.id,
        category: 'dining'
      })
    })

    const response = await PUT(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data).toBeDefined()
    expect(data.data.category).toBe('dining')
    expect(data.data.amount).toBe(100)
  })

  it('should successfully update transaction note', async () => {
    if (skipTests) return
    
    const supabase = createServerSupabaseClient()

    // Create transaction
    const { data: transaction, error: createError } = await supabase
      .from('transactions')
      .insert({
        user_id: testUserId,
        amount: 100,
        category: 'groceries',
        note: 'Original note'
      })
      .select()
      .single()

    if (createError || !transaction) {
      throw new Error('Failed to create test transaction')
    }

    createdTransactionIds.push(transaction.id!)

    // Update note
    const request = new NextRequest('http://localhost:3000/api/transactions/update', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        id: transaction.id,
        note: 'Updated note'
      })
    })

    const response = await PUT(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data).toBeDefined()
    expect(data.data.note).toBe('Updated note')
    expect(data.data.amount).toBe(100)
    expect(data.data.category).toBe('groceries')
  })

  it('should successfully update multiple fields at once', async () => {
    if (skipTests) return
    
    const supabase = createServerSupabaseClient()

    // Create transaction
    const { data: transaction, error: createError } = await supabase
      .from('transactions')
      .insert({
        user_id: testUserId,
        amount: 100,
        category: 'groceries',
        note: 'Original note'
      })
      .select()
      .single()

    if (createError || !transaction) {
      throw new Error('Failed to create test transaction')
    }

    createdTransactionIds.push(transaction.id!)

    // Update all fields
    const request = new NextRequest('http://localhost:3000/api/transactions/update', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${testToken}`
      },
      body: JSON.stringify({
        id: transaction.id,
        amount: 350.75,
        category: 'entertainment',
        note: 'Completely updated'
      })
    })

    const response = await PUT(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.data).toBeDefined()
    expect(data.data.amount).toBe(350.75)
    expect(data.data.category).toBe('entertainment')
    expect(data.data.note).toBe('Completely updated')
  })
})
