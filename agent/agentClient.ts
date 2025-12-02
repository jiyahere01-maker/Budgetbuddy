import OpenAI from 'openai';
import { createClient } from '@supabase/supabase-js';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export { openai, supabase };

export interface AgentContext {
  userId: string;
  recentMoods?: any[];
  recentTransactions?: any[];
  userProfile?: any;
  currentBudget?: any;
}

/**
 * Date range calculation utilities for agent operations
 */

/**
 * Get the date from N days ago at midnight UTC
 * @param days Number of days to go back
 * @returns ISO string of the date N days ago
 */
export function getDaysAgo(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  date.setUTCHours(0, 0, 0, 0);
  return date.toISOString();
}

/**
 * Get the date from 7 days ago (for recent transaction queries)
 * @returns ISO string of the date 7 days ago
 */
export function getLast7Days(): string {
  return getDaysAgo(7);
}

/**
 * Get the date from 30 days ago (for mood pattern queries)
 * @returns ISO string of the date 30 days ago
 */
export function getLast30Days(): string {
  return getDaysAgo(30);
}

/**
 * Get date range for the current week (Sunday to Saturday)
 * @returns Object with week_start and week_end ISO strings
 */
export function getCurrentWeekRange(): { week_start: string; week_end: string } {
  const now = new Date();
  const dayOfWeek = now.getUTCDay(); // 0 = Sunday, 6 = Saturday
  
  const weekStart = new Date(now);
  weekStart.setUTCDate(now.getUTCDate() - dayOfWeek);
  weekStart.setUTCHours(0, 0, 0, 0);
  
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekStart.getUTCDate() + 6);
  weekEnd.setUTCHours(23, 59, 59, 999);
  
  return {
    week_start: weekStart.toISOString(),
    week_end: weekEnd.toISOString(),
  };
}

/**
 * Error handling utilities for agent operations
 */

export class AgentError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: any
  ) {
    super(message);
    this.name = 'AgentError';
  }
}

/**
 * Wrap an async operation with error handling and logging
 * @param operation The async operation to execute
 * @param context Context information for logging
 * @returns Result of the operation or throws AgentError
 */
export async function withErrorHandling<T>(
  operation: () => Promise<T>,
  context: { component: string; userId?: string; operation: string }
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const agentError = new AgentError(
      `${context.component} failed: ${errorMessage}`,
      'AGENT_OPERATION_FAILED',
      {
        component: context.component,
        userId: context.userId,
        operation: context.operation,
        originalError: errorMessage,
      }
    );
    
    // Log error for monitoring
    console.error('[AgentError]', {
      timestamp: new Date().toISOString(),
      ...agentError.details,
    });
    
    throw agentError;
  }
}

/**
 * Enhanced getAgentContext with date range filtering and error handling
 * @param userId User ID to fetch context for
 * @param options Optional configuration for context retrieval
 * @returns Agent context with user data
 */
export async function getAgentContext(
  userId: string,
  options?: {
    moodDays?: number;
    transactionDays?: number;
    includeBudget?: boolean;
  }
): Promise<AgentContext> {
  return withErrorHandling(
    async () => {
      const moodDays = options?.moodDays || 30;
      const transactionDays = options?.transactionDays || 7;
      const includeBudget = options?.includeBudget ?? false;

      const moodCutoff = getDaysAgo(moodDays);
      const transactionCutoff = getDaysAgo(transactionDays);

      const [moods, transactions, profile] = await Promise.all([
        supabase
          .from('mood_entries')
          .select('*')
          .eq('user_id', userId)
          .gte('created_at', moodCutoff)
          .order('created_at', { ascending: false }),
        supabase
          .from('transactions')
          .select('*')
          .eq('user_id', userId)
          .gte('created_at', transactionCutoff)
          .order('created_at', { ascending: false }),
        supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .single(),
      ]);

      let budget;
      if (includeBudget) {
        const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
        budget = await supabase
          .from('budgets')
          .select('*')
          .eq('user_id', userId)
          .gte('month', currentMonth)
          .order('month', { ascending: false })
          .limit(1)
          .single();
      }

      return {
        userId,
        recentMoods: moods.data || [],
        recentTransactions: transactions.data || [],
        userProfile: profile.data,
        currentBudget: includeBudget ? budget?.data : undefined,
      };
    },
    {
      component: 'getAgentContext',
      userId,
      operation: 'fetch_user_context',
    }
  );
}
