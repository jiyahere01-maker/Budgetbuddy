/**
 * Integration tests for middleware and protected routes
 * Requirements: 1.5
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { NextRequest, NextResponse } from 'next/server'
import { middleware } from './middleware'

describe('Middleware - Protected Routes', () => {
  describe('Unauthenticated Access', () => {
    it('should redirect to auth page when accessing dashboard without authentication', () => {
      const request = new NextRequest(new URL('http://localhost:3000/dashboard'))
      
      const response = middleware(request)
      
      expect(response.status).toBe(307) // Redirect status
      expect(response.headers.get('location')).toContain('/auth')
      expect(response.headers.get('location')).toContain('redirect=%2Fdashboard')
    })

    it('should allow access to auth page without authentication', () => {
      const request = new NextRequest(new URL('http://localhost:3000/auth'))
      
      const response = middleware(request)
      
      expect(response.status).toBe(200)
    })

    it('should allow access to home page without authentication', () => {
      const request = new NextRequest(new URL('http://localhost:3000/'))
      
      const response = middleware(request)
      
      expect(response.status).toBe(200)
    })
  })

  describe('Authenticated Access', () => {
    it('should allow access to dashboard with authentication', () => {
      const request = new NextRequest(new URL('http://localhost:3000/dashboard'))
      
      // Add mock auth cookie
      request.cookies.set('sb-test-auth-token', 'mock-token')
      
      const response = middleware(request)
      
      expect(response.status).toBe(200)
    })

    it('should redirect to dashboard when accessing auth page with authentication', () => {
      const request = new NextRequest(new URL('http://localhost:3000/auth'))
      
      // Add mock auth cookie
      request.cookies.set('sb-test-auth-token', 'mock-token')
      
      const response = middleware(request)
      
      expect(response.status).toBe(307) // Redirect status
      expect(response.headers.get('location')).toContain('/dashboard')
    })

    it('should redirect to original destination after auth', () => {
      const request = new NextRequest(new URL('http://localhost:3000/auth?redirect=%2Fdashboard'))
      
      // Add mock auth cookie
      request.cookies.set('sb-test-auth-token', 'mock-token')
      
      const response = middleware(request)
      
      expect(response.status).toBe(307)
      expect(response.headers.get('location')).toContain('/dashboard')
      expect(response.headers.get('location')).not.toContain('redirect=')
    })
  })

  describe('Cookie Detection', () => {
    it('should detect Supabase auth token with project-specific name', () => {
      const request = new NextRequest(new URL('http://localhost:3000/dashboard'))
      
      // Add Supabase-style cookie
      request.cookies.set('sb-abcdefgh-auth-token', 'mock-token')
      
      const response = middleware(request)
      
      expect(response.status).toBe(200)
    })

    it('should not authenticate with non-auth cookies', () => {
      const request = new NextRequest(new URL('http://localhost:3000/dashboard'))
      
      // Add non-auth cookie
      request.cookies.set('some-other-cookie', 'value')
      
      const response = middleware(request)
      
      expect(response.status).toBe(307) // Should redirect
      expect(response.headers.get('location')).toContain('/auth')
    })
  })

  describe('API Routes', () => {
    it('should not intercept API routes', () => {
      const request = new NextRequest(new URL('http://localhost:3000/api/mood'))
      
      const response = middleware(request)
      
      // Middleware should pass through (not redirect)
      expect(response.status).toBe(200)
    })
  })
})
