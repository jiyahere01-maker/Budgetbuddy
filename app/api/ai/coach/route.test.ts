/**
 * Unit tests for AI coach API route
 * Tests edge cases: empty prompt and very long prompt handling
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from './route'
import { NextRequest } from 'next/server'
import * as supabaseClient from '@/lib/supabaseClient'
import * as ai from '@/lib/ai'

// Mock dependencies
vi.mock('@/lib/supabaseClient')
vi.mock('@/lib/ai')

describe('POST /api/ai/coach - Edge Cases', () => {
  const mockUser = { id: 'test-user-id', email: 'test@example.com' }
  const mockToken = 'mock-jwt-token'

  beforeEach(() => {
    vi.clearAllMocks()

    // Mock Supabase client
    const mockSupabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: mockUser },
          error: null
        })
      }
    }
    vi.mocked(supabaseClient.createServerSupabaseClient).mockReturnValue(mockSupabase as any)
  })

  it('should reject empty prompt', async () => {
    const request = new NextRequest('http://localhost:3000/api/ai/coach', {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${mockToken}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify({ prompt: '' })
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBe('Prompt is required')
  })

  it('should reject whitespace-only prompt', async () => {
    const request = new NextRequest('http://localhost:3000/api/ai/coach', {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${mockToken}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify({ prompt: '   \n\t  ' })
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBe('Prompt cannot be empty')
  })

  it('should reject very long prompt (over 5000 characters)', async () => {
    const longPrompt = 'a'.repeat(5001)
    
    const request = new NextRequest('http://localhost:3000/api/ai/coach', {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${mockToken}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify({ prompt: longPrompt })
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBe('Prompt is too long (maximum 5000 characters)')
  })

  it('should accept prompt at maximum length (5000 characters)', async () => {
    const maxLengthPrompt = 'a'.repeat(5000)
    const mockReply = 'Here is some helpful advice.'
    
    vi.mocked(ai.aiCoach).mockResolvedValue(mockReply)

    const request = new NextRequest('http://localhost:3000/api/ai/coach', {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${mockToken}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify({ prompt: maxLengthPrompt })
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.reply).toBe(mockReply)
    expect(ai.aiCoach).toHaveBeenCalledWith(maxLengthPrompt)
  })

  it('should handle missing prompt field', async () => {
    const request = new NextRequest('http://localhost:3000/api/ai/coach', {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${mockToken}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify({})
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBe('Prompt is required')
  })

  it('should handle non-string prompt', async () => {
    const request = new NextRequest('http://localhost:3000/api/ai/coach', {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${mockToken}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify({ prompt: 123 })
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBe('Prompt is required')
  })

  it('should successfully process valid prompt', async () => {
    const validPrompt = 'Should I buy this expensive gadget?'
    const mockReply = 'Consider waiting 24 hours before making this purchase. Ask yourself if this aligns with your financial goals.'
    
    vi.mocked(ai.aiCoach).mockResolvedValue(mockReply)

    const request = new NextRequest('http://localhost:3000/api/ai/coach', {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${mockToken}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify({ prompt: validPrompt })
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.reply).toBe(mockReply)
    expect(ai.aiCoach).toHaveBeenCalledWith(validPrompt)
  })

  it('should handle AI service failure gracefully', async () => {
    const validPrompt = 'Help me with my budget'
    
    vi.mocked(ai.aiCoach).mockRejectedValue(new Error('OpenAI API error'))

    const request = new NextRequest('http://localhost:3000/api/ai/coach', {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${mockToken}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify({ prompt: validPrompt })
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(503)
    expect(data.error).toBe('AI service is temporarily unavailable. Using default values.')
  })

  it('should require authentication', async () => {
    const request = new NextRequest('http://localhost:3000/api/ai/coach', {
      method: 'POST',
      headers: {
        'content-type': 'application/json'
      },
      body: JSON.stringify({ prompt: 'Help me' })
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(401)
    expect(data.error).toBe('Authentication required')
  })
})
