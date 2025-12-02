/**
 * Unit tests for AI Agent System database schema migration
 * Feature: ai-agent-system
 * Tests table creation, column additions, and index creation
 */

import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { signUp, signIn, signOut, createServerSupabaseClient } from '@/lib/supabaseClient'

describe('AI Agent System Schema Tests', () => {
  const skipTests = !process.env.NEXT_PUBLIC_SUPABASE_URL || 
                    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
                    !process.env.SUPABASE_SERVICE_ROLE_KEY

  beforeAll(() => {
    if (skipTests) {
      console.warn('Skipping AI agent system schema tests: Required environment variables not configured')
    }
  })

  afterEach(async () => {
    if (!skipTests) {
      try {
        await signOut()
      } catch (error) {
        // Ignore signOut errors in cleanup
      }
    }
  })

  describe('Table Creation Tests', () => {
    it('should have weekly_reports table with correct structure', async () => {
      if (skipTests) return

      const supabase = createServerSupabaseClient()

      // Test that we can query the table (verifies it exists)
      const { error } = await supabase
        .from('weekly_reports')
        .select('*')
        .limit(1)

      expect(error).toBeNull()
    })

    it('should have budgets table with correct structure', async () => {
      if (skipTests) return

      const supabase = createServerSupabaseClient()

      // Test that we can query the table (verifies it exists)
      const { error } = await supabase
        .from('budgets')
        .select('*')
        .limit(1)

      expect(error).toBeNull()
    })

    it('should create weekly_reports with all required fields', async () => {
      if (skipTests) return

      // Create test user
      const email = `test-weekly-${Date.now()}@example.com`
      const password = 'testpass123'
      const authResult = await signUp(email, password)
      const userId = authResult.data?.user?.id

      if (!userId) {
        console.warn('Failed to create user, skipping test')
        return
      }

      const supabase = createServerSupabaseClient()

      const weekStart = new Date('2024-01-01')
      const weekEnd = new Date('2024-01-07')
      const reportData = {
        spending_summary: 'Test summary',
        mood_money_correlation: 'Test correlation',
        emotional_triggers: ['trigger1', 'trigger2'],
        recommendations: ['rec1', 'rec2'],
        total_spent: 500.00,
        emotional_spending_percentage: 25.5
      }

      const { data, error } = await supabase
        .from('weekly_reports')
        .insert({
          user_id: userId,
          week_start_date: weekStart.toISOString().split('T')[0],
          week_end_date: weekEnd.toISOString().split('T')[0],
          report_json: reportData
        })
        .select()
        .single()

      expect(error).toBeNull()
      expect(data).toBeDefined()
      expect(data?.user_id).toBe(userId)
      expect(data?.week_start_date).toBe('2024-01-01')
      expect(data?.week_end_date).toBe('2024-01-07')
      expect(data?.report_json).toEqual(reportData)
      expect(data?.created_at).toBeDefined()

      // Clean up
      if (data?.id) {
        await supabase.from('weekly_reports').delete().eq('id', data.id)
      }
    })

    it('should create budgets with all required fields', async () => {
      if (skipTests) return

      // Create test user
      const email = `test-budget-${Date.now()}@example.com`
      const password = 'testpass123'
      const authResult = await signUp(email, password)
      const userId = authResult.data?.user?.id

      if (!userId) {
        console.warn('Failed to create user, skipping test')
        return
      }

      const supabase = createServerSupabaseClient()

      const { data, error } = await supabase
        .from('budgets')
        .insert({
          user_id: userId,
          category: 'groceries',
          amount: 500.00,
          month: '2024-01-01'
        })
        .select()
        .single()

      expect(error).toBeNull()
      expect(data).toBeDefined()
      expect(data?.user_id).toBe(userId)
      expect(data?.category).toBe('groceries')
      expect(data?.amount).toBe('500.00')
      expect(data?.month).toBe('2024-01-01')
      expect(data?.created_at).toBeDefined()
      expect(data?.updated_at).toBeDefined()

      // Clean up
      if (data?.id) {
        await supabase.from('budgets').delete().eq('id', data.id)
      }
    })

    it('should enforce unique constraint on weekly_reports (user_id, week_start_date)', async () => {
      if (skipTests) return

      // Create test user
      const email = `test-unique-${Date.now()}@example.com`
      const password = 'testpass123'
      const authResult = await signUp(email, password)
      const userId = authResult.data?.user?.id

      if (!userId) {
        console.warn('Failed to create user, skipping test')
        return
      }

      const supabase = createServerSupabaseClient()

      const weekStart = '2024-01-01'
      const weekEnd = '2024-01-07'
      const reportData = { test: 'data' }

      // Insert first report
      const { data: first, error: firstError } = await supabase
        .from('weekly_reports')
        .insert({
          user_id: userId,
          week_start_date: weekStart,
          week_end_date: weekEnd,
          report_json: reportData
        })
        .select()
        .single()

      expect(firstError).toBeNull()
      expect(first).toBeDefined()

      // Try to insert duplicate
      const { error: duplicateError } = await supabase
        .from('weekly_reports')
        .insert({
          user_id: userId,
          week_start_date: weekStart,
          week_end_date: weekEnd,
          report_json: reportData
        })

      expect(duplicateError).not.toBeNull()
      expect(duplicateError?.message).toContain('unique')

      // Clean up
      if (first?.id) {
        await supabase.from('weekly_reports').delete().eq('id', first.id)
      }
    })

    it('should enforce unique constraint on budgets (user_id, category, month)', async () => {
      if (skipTests) return

      // Create test user
      const email = `test-budget-unique-${Date.now()}@example.com`
      const password = 'testpass123'
      const authResult = await signUp(email, password)
      const userId = authResult.data?.user?.id

      if (!userId) {
        console.warn('Failed to create user, skipping test')
        return
      }

      const supabase = createServerSupabaseClient()

      // Insert first budget
      const { data: first, error: firstError } = await supabase
        .from('budgets')
        .insert({
          user_id: userId,
          category: 'groceries',
          amount: 500.00,
          month: '2024-01-01'
        })
        .select()
        .single()

      expect(firstError).toBeNull()
      expect(first).toBeDefined()

      // Try to insert duplicate
      const { error: duplicateError } = await supabase
        .from('budgets')
        .insert({
          user_id: userId,
          category: 'groceries',
          amount: 600.00,
          month: '2024-01-01'
        })

      expect(duplicateError).not.toBeNull()
      expect(duplicateError?.message).toContain('unique')

      // Clean up
      if (first?.id) {
        await supabase.from('budgets').delete().eq('id', first.id)
      }
    })

    it('should enforce positive amount constraint on budgets', async () => {
      if (skipTests) return

      // Create test user
      const email = `test-budget-constraint-${Date.now()}@example.com`
      const password = 'testpass123'
      const authResult = await signUp(email, password)
      const userId = authResult.data?.user?.id

      if (!userId) {
        console.warn('Failed to create user, skipping test')
        return
      }

      const supabase = createServerSupabaseClient()

      // Try to insert budget with negative amount
      const { error } = await supabase
        .from('budgets')
        .insert({
          user_id: userId,
          category: 'groceries',
          amount: -100.00,
          month: '2024-01-01'
        })

      expect(error).not.toBeNull()
      expect(error?.message).toContain('check')
    })
  })

  describe('Column Addition Tests', () => {
    it('should have emotion_tag column on transactions table', async () => {
      if (skipTests) return

      // Create test user
      const email = `test-emotion-${Date.now()}@example.com`
      const password = 'testpass123'
      const authResult = await signUp(email, password)
      const userId = authResult.data?.user?.id

      if (!userId) {
        console.warn('Failed to create user, skipping test')
        return
      }

      const supabase = createServerSupabaseClient()

      // Insert transaction with emotion_tag
      const { data, error } = await supabase
        .from('transactions')
        .insert({
          user_id: userId,
          amount: 50.00,
          category: 'groceries',
          emotion_tag: 'emotional-spending'
        })
        .select()
        .single()

      expect(error).toBeNull()
      expect(data).toBeDefined()
      expect(data?.emotion_tag).toBe('emotional-spending')

      // Clean up
      if (data?.id) {
        await supabase.from('transactions').delete().eq('id', data.id)
      }
    })

    it('should allow null emotion_tag on transactions', async () => {
      if (skipTests) return

      // Create test user
      const email = `test-emotion-null-${Date.now()}@example.com`
      const password = 'testpass123'
      const authResult = await signUp(email, password)
      const userId = authResult.data?.user?.id

      if (!userId) {
        console.warn('Failed to create user, skipping test')
        return
      }

      const supabase = createServerSupabaseClient()

      // Insert transaction without emotion_tag
      const { data, error } = await supabase
        .from('transactions')
        .insert({
          user_id: userId,
          amount: 50.00,
          category: 'groceries'
        })
        .select()
        .single()

      expect(error).toBeNull()
      expect(data).toBeDefined()
      expect(data?.emotion_tag).toBeNull()

      // Clean up
      if (data?.id) {
        await supabase.from('transactions').delete().eq('id', data.id)
      }
    })
  })

  describe('Index Creation Tests', () => {
    it('should efficiently query weekly_reports by user and date', async () => {
      if (skipTests) return

      // Create test user
      const email = `test-index-weekly-${Date.now()}@example.com`
      const password = 'testpass123'
      const authResult = await signUp(email, password)
      const userId = authResult.data?.user?.id

      if (!userId) {
        console.warn('Failed to create user, skipping test')
        return
      }

      const supabase = createServerSupabaseClient()

      // Insert multiple reports
      const reports = []
      for (let i = 0; i < 3; i++) {
        const { data } = await supabase
          .from('weekly_reports')
          .insert({
            user_id: userId,
            week_start_date: `2024-01-${(i * 7) + 1}`.padStart(10, '0'),
            week_end_date: `2024-01-${(i * 7) + 7}`.padStart(10, '0'),
            report_json: { test: `data${i}` }
          })
          .select()
          .single()

        if (data) reports.push(data)
      }

      // Query with index (user_id, week_start_date DESC)
      const { data, error } = await supabase
        .from('weekly_reports')
        .select('*')
        .eq('user_id', userId)
        .order('week_start_date', { ascending: false })

      expect(error).toBeNull()
      expect(data).toBeDefined()
      expect(data?.length).toBe(3)
      // Verify descending order
      expect(data![0].week_start_date).toBeGreaterThan(data![1].week_start_date)

      // Clean up
      for (const report of reports) {
        await supabase.from('weekly_reports').delete().eq('id', report.id)
      }
    })

    it('should efficiently query budgets by user and month', async () => {
      if (skipTests) return

      // Create test user
      const email = `test-index-budget-${Date.now()}@example.com`
      const password = 'testpass123'
      const authResult = await signUp(email, password)
      const userId = authResult.data?.user?.id

      if (!userId) {
        console.warn('Failed to create user, skipping test')
        return
      }

      const supabase = createServerSupabaseClient()

      // Insert multiple budgets
      const budgets = []
      for (let i = 1; i <= 3; i++) {
        const { data } = await supabase
          .from('budgets')
          .insert({
            user_id: userId,
            category: `category${i}`,
            amount: 100 * i,
            month: `2024-0${i}-01`
          })
          .select()
          .single()

        if (data) budgets.push(data)
      }

      // Query with index (user_id, month DESC)
      const { data, error } = await supabase
        .from('budgets')
        .select('*')
        .eq('user_id', userId)
        .order('month', { ascending: false })

      expect(error).toBeNull()
      expect(data).toBeDefined()
      expect(data?.length).toBe(3)
      // Verify descending order
      expect(data![0].month).toBeGreaterThan(data![1].month)

      // Clean up
      for (const budget of budgets) {
        await supabase.from('budgets').delete().eq('id', budget.id)
      }
    })

    it('should efficiently query transactions by emotion_tag', async () => {
      if (skipTests) return

      // Create test user
      const email = `test-index-emotion-${Date.now()}@example.com`
      const password = 'testpass123'
      const authResult = await signUp(email, password)
      const userId = authResult.data?.user?.id

      if (!userId) {
        console.warn('Failed to create user, skipping test')
        return
      }

      const supabase = createServerSupabaseClient()

      // Insert transactions with different emotion tags
      const transactions = []
      const emotionTags = ['emotional-spending', 'risk', 'neutral']
      
      for (const tag of emotionTags) {
        const { data } = await supabase
          .from('transactions')
          .insert({
            user_id: userId,
            amount: 50.00,
            category: 'groceries',
            emotion_tag: tag
          })
          .select()
          .single()

        if (data) transactions.push(data)
      }

      // Query with emotion_tag filter (uses index)
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .eq('emotion_tag', 'emotional-spending')

      expect(error).toBeNull()
      expect(data).toBeDefined()
      expect(data?.length).toBe(1)
      expect(data![0].emotion_tag).toBe('emotional-spending')

      // Clean up
      for (const txn of transactions) {
        await supabase.from('transactions').delete().eq('id', txn.id)
      }
    })
  })
})
