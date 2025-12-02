# Design Document: AI Agent System

## Overview

The AI Agent System extends BudgetBuddy with automated intelligence that responds to user actions and scheduled events. The system consists of three main components:

1. **Agent Hooks**: Automated functions triggered by database events (mood logging, transactions) or schedules (weekly summaries)
2. **MCP Server**: A Model Context Protocol server exposing structured tools for external AI agents to interact with user data
3. **Webhook Infrastructure**: Supabase Edge Functions that bridge database events to agent hooks

The system maintains security through Row Level Security (RLS) policies, ensuring user data isolation across all operations. All AI operations use OpenAI's GPT-4o-mini model for consistency with existing BudgetBuddy features.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        User Actions                          │
│              (Mood Logging, Transactions)                    │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                   Supabase Database                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ mood_entries │  │ transactions │  │   insights   │      │
│  └──────┬───────┘  └──────┬───────┘  └──────────────┘      │
│         │                  │                                 │
│    [TRIGGER]          [TRIGGER]                             │
└─────────┼──────────────────┼─────────────────────────────────┘
          │                  │
          ▼                  ▼
┌─────────────────────────────────────────────────────────────┐
│              Supabase Edge Functions (Webhooks)              │
│  ┌──────────────────┐    ┌──────────────────────┐          │
│  │ mood_insert      │    │ transaction_insert   │          │
│  └────────┬─────────┘    └────────┬─────────────┘          │
└───────────┼──────────────────────┼────────────────────────┘
            │                      │
            ▼                      ▼
┌─────────────────────────────────────────────────────────────┐
│                     Agent Runner                             │
│                  (Hook Dispatcher)                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │onMoodLogged  │  │onTransaction │  │weeklySummary │      │
│  │              │  │Added         │  │(Cron)        │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
└─────────┼──────────────────┼──────────────────┼─────────────┘
          │                  │                  │
          └──────────────────┴──────────────────┘
                             │
                             ▼
                    ┌────────────────┐
                    │  OpenAI API    │
                    │  (GPT-4o-mini) │
                    └────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                      MCP Server                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │transactions  │  │    mood      │  │   insights   │      │
│  │.list / .add  │  │    .list     │  │  .generate   │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│  ┌──────────────┐  ┌──────────────┐                        │
│  │   budget     │  │     user     │                        │
│  │   .update    │  │   .context   │                        │
│  └──────────────┘  └──────────────┘                        │
└─────────────────────────────────────────────────────────────┘
```

### Data Flow

**Mood Logging Flow:**
1. User creates mood entry → Database INSERT
2. Database trigger → Supabase Edge Function (mood_insert)
3. Edge Function → Agent Runner → onMoodLogged hook
4. Hook retrieves context (recent transactions, mood patterns)
5. Hook calls OpenAI for analysis
6. Hook saves insights to database

**Transaction Flow:**
1. User creates transaction → Database INSERT
2. Database trigger → Supabase Edge Function (transaction_insert)
3. Edge Function → Agent Runner → onTransactionAdded hook
4. Hook analyzes emotional context with OpenAI
5. Hook tags transaction and saves insight

**Weekly Summary Flow:**
1. Cron trigger (Sunday 00:00 UTC) → Agent Runner
2. Runner calls weeklySummary hook for all active users
3. Hook retrieves 7 days of data
4. Hook generates comprehensive summary with OpenAI
5. Hook saves to weekly_reports table

**MCP Tool Flow:**
1. External AI agent calls MCP tool via HTTP
2. MCP Server validates authentication (JWT token)
3. Tool executes with RLS-enabled Supabase client
4. Results filtered by RLS policies
5. Response returned to agent

## Components and Interfaces

### 1. Agent Hooks

#### onMoodLogged Hook

**Location:** `agent/hooks/onMoodLogged.ts`

**Interface:**
```typescript
export async function onMoodLogged(
  userId: string,
  moodData: {
    id: string;
    mood_label: string;
    mood_score: number;
    note?: string;
    created_at: string;
  }
): Promise<void>
```

**Responsibilities:**
- Retrieve recent transactions (last 7 days)
- Retrieve previous mood patterns (last 30 days)
- Generate AI analysis with OpenAI
- Create insight record with reaction message, emotional context, and risk indicator
- Handle errors gracefully with logging

**AI Prompt Structure:**
```
System: You are BudgetBuddy's mood analyzer. Analyze the user's current mood 
in context of their recent spending and mood history.

User Context:
- Current mood: {mood_label} (score: {mood_score})
- Note: {note}
- Recent transactions: {transactions}
- Mood patterns: {mood_history}

Generate JSON:
{
  "reaction": "Short empathetic message (1-2 sentences)",
  "emotional_context": "Daily emotional state summary (2-3 sentences)",
  "risk_indicator": "low" | "moderate" | "high"
}
```

#### onTransactionAdded Hook

**Location:** `agent/hooks/onTransactionAdded.ts`

**Interface:**
```typescript
export async function onTransactionAdded(
  userId: string,
  transactionData: {
    id: string;
    amount: number;
    category?: string;
    note?: string;
    created_at: string;
  }
): Promise<void>
```

**Responsibilities:**
- Retrieve recent mood entries (last 3 days)
- Analyze emotional context with OpenAI
- Determine emotion tag: "emotional-spending", "risk", or "neutral"
- Generate short insight explaining emotional context
- Update transaction with emotion tag
- Save insight to database

**AI Prompt Structure:**
```
System: You are BudgetBuddy's transaction analyzer. Determine if this purchase 
was influenced by emotions based on recent mood data.

Transaction:
- Amount: ${amount}
- Category: {category}
- Note: {note}

Recent Moods:
{mood_entries}

Generate JSON:
{
  "emotion_tag": "emotional-spending" | "risk" | "neutral",
  "insight": "Brief explanation (1-2 sentences)",
  "confidence": 0.0-1.0
}
```

#### weeklySummary Hook

**Location:** `agent/hooks/weeklySummary.ts`

**Interface:**
```typescript
export async function weeklySummary(userId: string): Promise<void>
```

**Responsibilities:**
- Retrieve all transactions from last 7 days
- Retrieve all mood entries from last 7 days
- Generate comprehensive weekly analysis with OpenAI
- Save summary to weekly_reports table
- Handle batch processing for multiple users

**AI Prompt Structure:**
```
System: You are BudgetBuddy's weekly analyst. Create a comprehensive summary 
of the user's financial and emotional week.

Weekly Data:
Transactions: {transactions}
Moods: {mood_entries}

Generate JSON:
{
  "spending_summary": "Overview of spending patterns (2-3 sentences)",
  "mood_money_correlation": "Key correlations observed (2-3 sentences)",
  "emotional_triggers": ["trigger1", "trigger2", ...],
  "recommendations": ["recommendation1", "recommendation2", ...],
  "total_spent": number,
  "emotional_spending_percentage": number
}
```

### 2. Agent Runner

**Location:** `agent/agentRunner.ts`

**Interface:**
```typescript
export type HookType = 'mood_logged' | 'transaction_added' | 'weekly_summary';

export interface HookPayload {
  type: HookType;
  userId: string;
  data: any;
}

export async function runHook(payload: HookPayload): Promise<any>
```

**Responsibilities:**
- Dispatch hook calls based on type
- Provide unified error handling
- Log hook execution for monitoring
- Return hook results to caller

### 3. MCP Server

**Location:** `mcp/server.ts`

**Core Interface:**
```typescript
export interface MCPServer {
  handleRequest(request: MCPRequest): Promise<MCPResponse>;
  listTools(): MCPTool[];
}

export interface MCPRequest {
  tool: string;
  parameters: Record<string, any>;
  auth: {
    userId: string;
    token: string;
  };
}

export interface MCPResponse {
  success: boolean;
  data?: any;
  error?: string;
}

export interface MCPTool {
  name: string;
  description: string;
  parameters: JSONSchema;
}
```

**Tool Implementations:**

#### transactions.list

**Location:** `mcp/tools/transactions.list.ts`

**Parameters:**
```typescript
{
  start_date?: string;  // ISO 8601 format
  end_date?: string;    // ISO 8601 format
  category?: string;
  min_amount?: number;
  max_amount?: number;
  emotion_tag?: 'emotional-spending' | 'risk' | 'neutral';
}
```

**Returns:** Array of Transaction objects

#### transactions.add

**Location:** `mcp/tools/transactions.add.ts`

**Parameters:**
```typescript
{
  amount: number;        // Required, positive
  category: string;      // Required, non-empty
  note?: string;
  emotion_context?: string;
}
```

**Returns:** Created Transaction object with ID

#### mood.list

**Location:** `mcp/tools/mood.list.ts`

**Parameters:**
```typescript
{
  limit?: number;        // Default: 10, Max: 100
  start_date?: string;
  end_date?: string;
}
```

**Returns:** Array of MoodEntry objects

#### insights.generate

**Location:** `mcp/tools/insights.generate.ts`

**Parameters:**
```typescript
{
  type: 'risk' | 'summary' | 'category';
  category?: string;     // Required if type='category'
}
```

**Returns:** Generated Insight object

#### budget.update

**Location:** `mcp/tools/budget.update.ts`

**Parameters:**
```typescript
{
  category: string;
  amount: number;        // Positive number
  month?: string;        // ISO format YYYY-MM, defaults to current
}
```

**Returns:** Updated Budget object

#### user.context

**Location:** `mcp/tools/user.context.ts`

**Parameters:** None (uses authenticated user)

**Returns:**
```typescript
{
  user_profile: UserProfile;
  latest_mood: MoodEntry | null;
  recent_transactions: Transaction[];  // Last 10
  current_budget: Budget;
  risk_level: 'low' | 'moderate' | 'high';
}
```

### 4. Webhook Functions

#### mood_insert Webhook

**Location:** `supabase/functions/mood_insert/index.ts`

**Trigger:** INSERT on mood_entries table

**Payload:**
```typescript
{
  type: 'INSERT',
  table: 'mood_entries',
  record: MoodEntry,
  old_record: null
}
```

**Responsibilities:**
- Extract mood data from trigger payload
- Call Agent Runner with 'mood_logged' hook type
- Handle webhook retry logic (3 attempts with exponential backoff)
- Log execution for monitoring

#### transaction_insert Webhook

**Location:** `supabase/functions/transaction_insert/index.ts`

**Trigger:** INSERT on transactions table

**Payload:**
```typescript
{
  type: 'INSERT',
  table: 'transactions',
  record: Transaction,
  old_record: null
}
```

**Responsibilities:**
- Extract transaction data from trigger payload
- Call Agent Runner with 'transaction_added' hook type
- Handle webhook retry logic
- Log execution for monitoring

### 5. Agent Client

**Location:** `agent/agentClient.ts`

**Responsibilities:**
- Provide configured OpenAI client
- Provide configured Supabase client (service role)
- Expose getAgentContext helper for retrieving user data
- Centralize client configuration

## Data Models

### New Tables

#### weekly_reports

```sql
CREATE TABLE weekly_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  week_start_date DATE NOT NULL,
  week_end_date DATE NOT NULL,
  report_json JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_user_week UNIQUE(user_id, week_start_date)
);

CREATE INDEX idx_weekly_reports_user_date 
  ON weekly_reports(user_id, week_start_date DESC);
```

**report_json structure:**
```typescript
{
  spending_summary: string;
  mood_money_correlation: string;
  emotional_triggers: string[];
  recommendations: string[];
  total_spent: number;
  emotional_spending_percentage: number;
}
```

#### budgets (if not exists)

```sql
CREATE TABLE budgets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category VARCHAR(100) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
  month DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_user_category_month UNIQUE(user_id, category, month)
);

CREATE INDEX idx_budgets_user_month 
  ON budgets(user_id, month DESC);
```

### Modified Tables

#### transactions

Add new column for emotion tagging:

```sql
ALTER TABLE transactions 
ADD COLUMN emotion_tag VARCHAR(50);

CREATE INDEX idx_transactions_emotion_tag 
  ON transactions(user_id, emotion_tag) 
  WHERE emotion_tag IS NOT NULL;
```

### Database Triggers

#### Mood Insert Trigger

```sql
CREATE OR REPLACE FUNCTION notify_mood_insert()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM net.http_post(
    url := 'https://[project-ref].supabase.co/functions/v1/mood_insert',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.service_role_key')
    ),
    body := jsonb_build_object(
      'type', 'INSERT',
      'table', 'mood_entries',
      'record', row_to_json(NEW)
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER mood_insert_trigger
AFTER INSERT ON mood_entries
FOR EACH ROW
EXECUTE FUNCTION notify_mood_insert();
```

#### Transaction Insert Trigger

```sql
CREATE OR REPLACE FUNCTION notify_transaction_insert()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM net.http_post(
    url := 'https://[project-ref].supabase.co/functions/v1/transaction_insert',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.service_role_key')
    ),
    body := jsonb_build_object(
      'type', 'INSERT',
      'table', 'transactions',
      'record', row_to_json(NEW)
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER transaction_insert_trigger
AFTER INSERT ON transactions
FOR EACH ROW
EXECUTE FUNCTION notify_transaction_insert();
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Property Reflection

After analyzing all acceptance criteria, several properties can be consolidated:

**Consolidations:**
- Properties 2.4, 2.5, 2.6 (emotion tagging) can be combined into one property about correct tag assignment based on context
- Properties 4.2, 4.3, 4.4, 4.5, 4.6 (transaction filtering) can be combined into one property about filter correctness
- Properties 7.2, 7.3, 7.4 (insight types) can be combined into one property about type-specific generation
- Properties 9.2, 9.3, 9.4, 9.5, 9.6 (user context fields) can be combined into one property about complete context

**Redundancies:**
- Authentication testing (4.1, 5.1, 6.1, 7.1, 8.1, 9.1) are all the same pattern - consolidate to examples
- Database persistence properties (1.7, 2.8, 3.8) follow same pattern - can be combined

### Correctness Properties

**Property 1: Hook data retrieval completeness**
*For any* user and hook execution (onMoodLogged or onTransactionAdded or weeklySummary), when the hook retrieves historical data, all returned records should fall within the specified date range (7 days for transactions/moods in onMoodLogged, 30 days for mood patterns, 7 days for weekly summary)
**Validates: Requirements 1.2, 1.3, 3.2, 3.3**

**Property 2: AI output structure validity**
*For any* hook execution that calls AI (onMoodLogged, onTransactionAdded, weeklySummary), the returned AI response should contain all required fields with correct types (reaction/insight as string, risk_indicator as enum, emotion_tag as enum, report fields as specified types)
**Validates: Requirements 1.4, 1.5, 2.2, 2.3, 2.7, 3.4, 3.5, 3.6, 3.7**

**Property 3: Risk indicator generation**
*For any* mood entry with mood_score >= 7, the onMoodLogged hook should generate a risk_indicator of "moderate" or "high", and for mood_score < 4, it should generate "low"
**Validates: Requirements 1.6**

**Property 4: Emotion tag assignment correctness**
*For any* transaction analyzed by onTransactionAdded, the assigned emotion_tag should be exactly one of "emotional-spending", "risk", or "neutral", and should match the AI's confidence assessment (high confidence emotional context → "emotional-spending" or "risk", low confidence → "neutral")
**Validates: Requirements 2.4, 2.5, 2.6**

**Property 5: Hook persistence completeness**
*For any* successful hook execution (onMoodLogged, onTransactionAdded, weeklySummary), all generated insights or reports should be persisted to the appropriate table (insights or weekly_reports) with all required fields populated
**Validates: Requirements 1.7, 2.8, 3.8**

**Property 6: Transaction list filtering correctness**
*For any* call to transactions.list with filter parameters (start_date, end_date, category, min_amount, max_amount, emotion_tag), all returned transactions should satisfy ALL provided filter conditions
**Validates: Requirements 4.2, 4.3, 4.4, 4.5, 4.6**

**Property 7: Transaction list output format**
*For any* call to transactions.list, the response should be a JSON array where each element is a valid Transaction object with all required fields
**Validates: Requirements 4.7**

**Property 8: Transaction add validation**
*For any* call to transactions.add, if amount <= 0 or category is empty/whitespace, the tool should reject the request with a validation error, and if amount > 0 and category is non-empty, the tool should succeed
**Validates: Requirements 5.2, 5.3**

**Property 9: Transaction add persistence**
*For any* successful call to transactions.add with valid parameters, the created transaction should be retrievable from the database and should contain all provided fields including optional emotion_context if supplied
**Validates: Requirements 5.4, 5.5, 5.6**

**Property 10: Mood list ordering**
*For any* call to mood.list, the returned mood entries should be ordered by created_at in descending order (newest first)
**Validates: Requirements 6.2**

**Property 11: Mood list completeness**
*For any* call to mood.list, each returned mood entry should include emotion classification data (mood_label, mood_score, reasoning)
**Validates: Requirements 6.3, 6.4**

**Property 12: Insight generation type specificity**
*For any* call to insights.generate with a specific type ("risk", "summary", or "category"), the generated insight should contain content relevant to that type (risk analysis for "risk", overview for "summary", category-specific analysis for "category")
**Validates: Requirements 7.2, 7.3, 7.4, 7.5**

**Property 13: Budget update validation**
*For any* call to budget.update, if amount <= 0, the tool should reject the request, and if amount > 0, the tool should update the budget and return the updated object
**Validates: Requirements 8.2, 8.3, 8.4**

**Property 14: User context completeness**
*For any* call to user.context, the returned object should contain all required fields: user_profile, latest_mood (or null), recent_transactions (array of up to 10), current_budget, and risk_level
**Validates: Requirements 9.2, 9.3, 9.4, 9.5, 9.6, 9.7**

**Property 15: Webhook hook invocation**
*For any* webhook execution (mood_insert or transaction_insert), the webhook should call the corresponding agent hook (onMoodLogged or onTransactionAdded) with the complete record data from the trigger payload
**Validates: Requirements 10.2, 10.4**

**Property 16: MCP tool authentication**
*For any* MCP tool execution, the tool should use a Supabase client configured with the authenticated user's token, ensuring RLS policies are enforced
**Validates: Requirements 11.1**

## Error Handling

### Agent Hooks Error Handling

**Principles:**
- Hooks should never throw unhandled exceptions that crash the webhook
- All errors should be logged with context (userId, hook type, error details)
- Failed hooks should not prevent database operations from completing
- Partial failures should be handled gracefully (e.g., if AI fails, save a default insight)

**Error Scenarios:**

1. **AI Service Failures:**
   - Timeout (>3 seconds): Return default/neutral response
   - API error: Log error, return default response
   - Invalid JSON response: Log error, return default response

2. **Database Failures:**
   - Query timeout: Retry once, then log and fail gracefully
   - Connection error: Retry with exponential backoff (3 attempts)
   - RLS violation: Log security event, return empty result

3. **Data Validation Failures:**
   - Missing required fields: Log error, skip processing
   - Invalid data types: Log error, skip processing
   - Out-of-range values: Clamp to valid range or skip

**Error Response Format:**
```typescript
{
  success: false,
  error: {
    code: 'ERROR_CODE',
    message: 'Human-readable message',
    details: { /* context */ }
  }
}
```

### MCP Server Error Handling

**HTTP Status Codes:**
- 200: Success
- 400: Bad Request (validation error)
- 401: Unauthorized (missing/invalid auth token)
- 403: Forbidden (RLS policy violation)
- 404: Not Found (resource doesn't exist)
- 500: Internal Server Error (unexpected error)

**Validation Errors:**
- Return 400 with detailed field-level errors
- Include which parameters failed validation and why

**Authentication Errors:**
- Return 401 for missing or expired tokens
- Return 403 for valid tokens with insufficient permissions

**Rate Limiting:**
- Implement per-user rate limits (100 requests/minute)
- Return 429 Too Many Requests when exceeded

### Webhook Error Handling

**Retry Logic:**
- Automatic retry on 5xx errors (3 attempts)
- Exponential backoff: 1s, 2s, 4s
- No retry on 4xx errors (client errors)

**Dead Letter Queue:**
- Failed webhooks after 3 retries go to DLQ
- Manual review and reprocessing capability
- Alert on DLQ threshold (>10 messages)

## Testing Strategy

### Unit Testing

**Framework:** Vitest with React Testing Library

**Coverage Requirements:**
- All agent hooks: 90%+ coverage
- All MCP tools: 90%+ coverage
- Error handling paths: 100% coverage

**Mock Strategy:**
- Mock OpenAI API responses for deterministic tests
- Mock Supabase client for database operations
- Use test fixtures for consistent data

**Unit Test Categories:**

1. **Agent Hook Tests:**
   - Test data retrieval with various date ranges
   - Test AI response parsing and validation
   - Test error handling (AI failures, DB failures)
   - Test insight persistence

2. **MCP Tool Tests:**
   - Test input validation (valid/invalid inputs)
   - Test filtering logic with various combinations
   - Test authentication and authorization
   - Test error responses

3. **Webhook Tests:**
   - Test payload parsing
   - Test hook invocation
   - Test retry logic
   - Test error handling

**Example Unit Test Structure:**
```typescript
describe('onMoodLogged', () => {
  it('should retrieve transactions from last 7 days', async () => {
    // Arrange: Mock Supabase client
    const mockSupabase = createMockSupabase();
    const userId = 'test-user-id';
    const moodData = createMockMoodEntry();
    
    // Act: Call hook
    await onMoodLogged(userId, moodData);
    
    // Assert: Verify query parameters
    expect(mockSupabase.from).toHaveBeenCalledWith('transactions');
    expect(mockSupabase.gte).toHaveBeenCalledWith(
      'created_at',
      expect.any(String) // 7 days ago
    );
  });
});
```

### Property-Based Testing

**Framework:** fast-check (already in dependencies)

**Configuration:**
- Minimum 100 iterations per property test
- Seed-based reproducibility for failed tests
- Shrinking enabled for minimal counterexamples

**Property Test Requirements:**

Each correctness property MUST be implemented as a property-based test with the following:
- Comment tag: `**Feature: ai-agent-system, Property {number}: {property_text}**`
- Generators for all input types (users, moods, transactions, dates, etc.)
- Assertions that verify the property holds for all generated inputs

**Generator Strategy:**

1. **Smart Generators:**
   - Generate valid date ranges (start < end)
   - Generate realistic transaction amounts ($0.01 - $10,000)
   - Generate valid mood scores (0-10)
   - Generate realistic categories from predefined list

2. **Edge Case Generators:**
   - Empty arrays
   - Boundary values (0, max values)
   - Special characters in strings
   - Very long strings
   - Null/undefined where optional

**Example Property Test:**
```typescript
/**
 * Feature: ai-agent-system, Property 6: Transaction list filtering correctness
 * Validates: Requirements 4.2, 4.3, 4.4, 4.5, 4.6
 */
describe('Property: Transaction list filtering', () => {
  it('should return only transactions matching all filters', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(transactionGenerator(), { minLength: 10, maxLength: 100 }),
        fc.date(),
        fc.date(),
        fc.string({ minLength: 1, maxLength: 50 }),
        fc.double({ min: 0, max: 10000 }),
        fc.double({ min: 0, max: 10000 }),
        async (transactions, startDate, endDate, category, minAmount, maxAmount) => {
          // Arrange: Seed database with transactions
          await seedTransactions(transactions);
          
          // Act: Call transactions.list with filters
          const result = await transactionsList({
            start_date: startDate.toISOString(),
            end_date: endDate.toISOString(),
            category,
            min_amount: minAmount,
            max_amount: maxAmount,
          });
          
          // Assert: All returned transactions match filters
          for (const txn of result) {
            expect(new Date(txn.created_at)).toBeGreaterThanOrEqual(startDate);
            expect(new Date(txn.created_at)).toBeLessThanOrEqual(endDate);
            expect(txn.category).toBe(category);
            expect(txn.amount).toBeGreaterThanOrEqual(minAmount);
            expect(txn.amount).toBeLessThanOrEqual(maxAmount);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### Integration Testing

**Scope:**
- End-to-end webhook → hook → database flow
- Real Supabase database (test instance)
- Real OpenAI API (with test API key)

**Integration Test Cases:**

1. **Mood Logging Flow:**
   - Insert mood entry → Verify webhook triggered → Verify insight created

2. **Transaction Flow:**
   - Insert transaction → Verify webhook triggered → Verify emotion tag added

3. **MCP Tool Flow:**
   - Call transactions.add → Verify transaction created → Verify webhook triggered

**Test Database Management:**
- Use separate test database instance
- Clean up after each test
- Use transactions for isolation where possible

### Test Organization

**File Structure:**
```
agent/
  hooks/
    onMoodLogged.ts
    onMoodLogged.test.ts          # Unit tests
    onMoodLogged.property.test.ts # Property tests
    onTransactionAdded.ts
    onTransactionAdded.test.ts
    onTransactionAdded.property.test.ts
    weeklySummary.ts
    weeklySummary.test.ts
    weeklySummary.property.test.ts

mcp/
  tools/
    transactions.list.ts
    transactions.list.test.ts
    transactions.list.property.test.ts
    transactions.add.ts
    transactions.add.test.ts
    transactions.add.property.test.ts
    # ... other tools

  server.test.ts                  # MCP server unit tests
  server.integration.test.ts      # Integration tests

supabase/
  functions/
    mood_insert/
      index.test.ts
    transaction_insert/
      index.test.ts

__tests__/
  fixtures/                       # Test data fixtures
  generators/                     # fast-check generators
  mocks/                          # Mock implementations
```

## Security Considerations

### Row Level Security (RLS)

**Policy Requirements:**

All tables MUST have RLS enabled with policies that:
1. Allow users to read only their own data
2. Allow users to insert only with their own user_id
3. Allow users to update only their own data
4. Allow users to delete only their own data

**Service Role Usage:**

The service role key should ONLY be used in:
- Webhook functions (to bypass RLS for system operations)
- Agent hooks (when operating on behalf of the system)
- Weekly summary cron job (batch processing)

MCP tools MUST NOT use service role - they must use user tokens.

**Token Validation:**

All MCP endpoints must:
1. Extract JWT token from Authorization header
2. Validate token signature and expiration
3. Extract user_id from token claims
4. Create Supabase client with user token (not service role)

### API Security

**Rate Limiting:**
- Per-user: 100 requests/minute
- Per-IP: 1000 requests/minute
- Webhook endpoints: No rate limit (internal only)

**Input Validation:**
- Sanitize all user inputs
- Validate data types and ranges
- Reject requests with invalid JSON
- Limit string lengths (max 10,000 characters)

**CORS Configuration:**
- MCP endpoints: Restrict to authorized origins
- Webhook endpoints: Internal only (no CORS)

### Secrets Management

**Environment Variables:**
- `OPENAI_API_KEY`: OpenAI API key (server-side only)
- `SUPABASE_SERVICE_ROLE_KEY`: Service role key (server-side only)
- `NEXT_PUBLIC_SUPABASE_URL`: Supabase URL (public)
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Anon key (public)

**Secret Rotation:**
- Rotate service role key quarterly
- Rotate OpenAI API key quarterly
- Update all deployments simultaneously

## Performance Considerations

### Agent Hook Performance

**Targets:**
- Hook execution: <2 seconds (95th percentile)
- AI API calls: <3 seconds (with timeout)
- Database queries: <500ms (95th percentile)

**Optimization Strategies:**
- Parallel data fetching (Promise.all)
- Limit historical data queries (7/30 days max)
- Index all query columns
- Cache user profiles (5 minute TTL)

### MCP Server Performance

**Targets:**
- Tool execution: <1 second (95th percentile)
- Concurrent requests: 100+ per second
- Memory usage: <512MB per instance

**Optimization Strategies:**
- Connection pooling for Supabase
- Streaming responses for large datasets
- Pagination for list operations (max 100 items)
- Caching for user context (1 minute TTL)

### Database Performance

**Indexes Required:**
```sql
-- Existing indexes
CREATE INDEX idx_mood_entries_user_date 
  ON mood_entries(user_id, created_at DESC);

CREATE INDEX idx_transactions_user_date 
  ON transactions(user_id, created_at DESC);

-- New indexes
CREATE INDEX idx_transactions_emotion_tag 
  ON transactions(user_id, emotion_tag) 
  WHERE emotion_tag IS NOT NULL;

CREATE INDEX idx_weekly_reports_user_date 
  ON weekly_reports(user_id, week_start_date DESC);

CREATE INDEX idx_insights_user_date 
  ON insights(user_id, created_at DESC);
```

**Query Optimization:**
- Use EXPLAIN ANALYZE for slow queries
- Limit result sets (max 1000 rows)
- Use covering indexes where possible
- Avoid N+1 queries with joins

## Deployment Strategy

### Environment Setup

**Development:**
- Local Supabase instance (Docker)
- OpenAI test API key
- Webhook tunneling (ngrok) for local testing

**Staging:**
- Separate Supabase project
- Separate OpenAI API key
- Full webhook integration
- Cron jobs disabled

**Production:**
- Production Supabase project
- Production OpenAI API key
- Full webhook integration
- Cron jobs enabled

### Deployment Steps

1. **Database Migration:**
   - Run migration scripts for new tables
   - Create database triggers
   - Enable RLS policies
   - Verify indexes

2. **Deploy Webhook Functions:**
   - Deploy mood_insert function
   - Deploy transaction_insert function
   - Test webhook endpoints
   - Verify retry logic

3. **Deploy Application Code:**
   - Deploy agent hooks
   - Deploy MCP server
   - Deploy API routes
   - Verify environment variables

4. **Enable Cron Jobs:**
   - Configure weekly summary schedule
   - Test cron execution
   - Monitor for failures

5. **Monitoring Setup:**
   - Configure error tracking (Sentry)
   - Set up performance monitoring
   - Create alerting rules
   - Dashboard for key metrics

### Rollback Plan

**Rollback Triggers:**
- Error rate >5%
- P95 latency >5 seconds
- Database connection failures
- AI API failures >20%

**Rollback Steps:**
1. Disable cron jobs
2. Disable database triggers
3. Revert application deployment
4. Verify system stability
5. Investigate and fix issues

## Monitoring and Observability

### Metrics to Track

**Agent Hooks:**
- Execution count (by hook type)
- Execution duration (P50, P95, P99)
- Success/failure rate
- AI API latency
- Database query latency

**MCP Server:**
- Request count (by tool)
- Response time (P50, P95, P99)
- Error rate (by error type)
- Authentication failures
- Rate limit hits

**Webhooks:**
- Trigger count
- Retry count
- Dead letter queue size
- End-to-end latency

### Logging Strategy

**Log Levels:**
- ERROR: Failures requiring investigation
- WARN: Degraded performance or retries
- INFO: Normal operations (hook executions, tool calls)
- DEBUG: Detailed execution traces (dev only)

**Log Format:**
```json
{
  "timestamp": "2024-01-01T00:00:00Z",
  "level": "INFO",
  "component": "onMoodLogged",
  "userId": "user-id",
  "message": "Hook executed successfully",
  "duration_ms": 1234,
  "metadata": {
    "mood_score": 7,
    "risk_level": "moderate"
  }
}
```

### Alerting Rules

**Critical Alerts (Page immediately):**
- Error rate >10% for 5 minutes
- Webhook dead letter queue >50 messages
- Database connection failures
- AI API complete outage

**Warning Alerts (Notify during business hours):**
- Error rate >5% for 15 minutes
- P95 latency >3 seconds for 10 minutes
- AI API error rate >20%
- Cron job failures

## Future Enhancements

### Phase 2 Features

1. **Multi-Model AI Support:**
   - Support for multiple AI providers (Anthropic, Gemini)
   - Model selection based on task type
   - Fallback to alternative models on failure

2. **Advanced Analytics:**
   - Trend detection across weeks/months
   - Predictive modeling for spending patterns
   - Anomaly detection for unusual transactions

3. **Real-Time Notifications:**
   - Push notifications for high-risk moods
   - SMS alerts for large transactions
   - Email summaries of weekly reports

4. **Enhanced MCP Tools:**
   - Batch operations (add multiple transactions)
   - Advanced querying (aggregations, grouping)
   - Export tools (CSV, PDF reports)

### Scalability Improvements

1. **Async Processing:**
   - Queue-based hook execution
   - Background job processing
   - Distributed task scheduling

2. **Caching Layer:**
   - Redis for user context caching
   - CDN for static MCP responses
   - Query result caching

3. **Database Sharding:**
   - Partition by user_id for large datasets
   - Read replicas for analytics queries
   - Archive old data to cold storage

## Conclusion

This design provides a comprehensive AI agent system that extends BudgetBuddy with automated intelligence and external agent integration. The system maintains security through RLS, ensures reliability through comprehensive testing, and provides observability through detailed monitoring.

Key design decisions:
- **Webhook-based architecture** for real-time responsiveness
- **MCP protocol** for standardized agent integration
- **Property-based testing** for comprehensive correctness validation
- **Graceful degradation** for AI service failures
- **RLS-first security** for data isolation

The implementation will be done incrementally, with each component tested thoroughly before integration.
