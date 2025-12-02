// Core data model types

export type MoodEntry = {
  id?: string;
  user_id?: string;
  mood_label: string;
  mood_score: number;
  note?: string;
  created_at?: string;
}

export type Transaction = {
  id?: string;
  user_id?: string;
  amount: number;
  category?: string;
  note?: string;
  is_impulse?: boolean;
  emotion_trigger?: string;
  mood?: string; // NEW: mood label
  emotion_tag?: 'emotional-spending' | 'risk' | 'neutral'; // NEW: AI-assigned emotion tag
  deleted_at?: string | null; // NEW: soft delete timestamp
  created_at?: string;
}

export type Insight = {
  id?: string;
  user_id?: string;
  insight_json: {
    title: string;
    summary: string;
    nudge: string;
    changes: Array<{
      category: string;
      changePercent: number;
    }>;
  };
  created_at?: string;
}

// AI service response types

export type MoodClassification = {
  mood_label: string;
  mood_score: number;
  reasoning: string;
}

export type InsightGeneration = {
  title: string;
  summary: string;
  nudge: string;
  changes: Array<{
    category: string;
    changePercent: number;
  }>;
}

// API response types

export type ApiResponse<T> = {
  data?: T;
  error?: string;
}

export type MoodApiResponse = ApiResponse<MoodEntry>;
export type TransactionApiResponse = ApiResponse<Transaction>;
export type InsightApiResponse = ApiResponse<Insight>;

export type CoachApiResponse = {
  reply: string;
}

// API request types

export type MoodRequest = {
  text: string;
}

export type TransactionRequest = {
  amount: number;
  category: string;
  note?: string;
}

export type CoachRequest = {
  prompt: string;
}

// Risk detection types

export type RiskLevel = 'low' | 'moderate' | 'high'

export type RiskAssessment = {
  isHighRisk: boolean
  riskLevel: RiskLevel
  shouldSuggestCooldown: boolean
  cooldownHours: number
  alternativeActivities: string[]
}

export type BudgetAdjustment = {
  shouldTightenLimits: boolean
  shouldAllowTreats: boolean
  limitMultiplier: number
  treatBudget: number
  reasoning: string
}

// Transaction history module types

export type TransactionFilters = {
  startDate?: Date | null;
  endDate?: Date | null;
  category?: string | null;
  minAmount?: number;
  maxAmount?: number;
  searchText?: string;
}

export type TransactionSort = {
  sortBy: 'date' | 'amount' | 'category';
  sortOrder: 'asc' | 'desc';
}

export type PaginationParams = {
  limit: number;
  offset: number;
}

export type TransactionListResponse = {
  data?: {
    transactions: Transaction[];
    total: number;
  };
  error?: string;
}

export type TransactionUpdateRequest = {
  id: string;
  amount?: number;
  category?: string;
  note?: string;
}

export type TransactionDeleteRequest = {
  id: string;
  hard?: boolean;
}
