# Design Document

## Overview

BudgetBuddy is a full-stack emotion-aware personal finance application built with Next.js 15 (App Router), TypeScript, Supabase, and OpenAI. The architecture follows a modern serverless pattern with React Server Components for optimal performance, API routes for backend logic, and Supabase for authentication and data persistence. The AI emotion engine analyzes user text input to classify mood states and correlate them with spending patterns, enabling adaptive budget recommendations and impulse-spending prevention.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Client Layer                         │
│  (Next.js App Router - React Server & Client Components)    │
└─────────────────┬───────────────────────────────────────────┘
                  │
┌─────────────────▼───────────────────────────────────────────┐
│                      API Routes Layer                        │
│     /api/mood, /api/transactions, /api/insights,            │
│              /api/ai/coach                                   │
└─────────────────┬───────────────────────────────────────────┘
                  │
        ┌─────────┴─────────┐
        │                   │
┌───────▼────────┐  ┌──────▼──────────┐
│  AI Services   │  │    Supabase     │
│   (OpenAI)     │  │  (Auth + DB)    │
└────────────────┘  └─────────────────┘
```

### Technology Stack

- **Frontend**: Next.js 15 with App Router, React 18, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes (serverless functions)
- **Database**: Supabase PostgreSQL with Row Level Security
- **Authentication**: Supabase Auth
- **AI/ML**: OpenAI GPT-4o-mini for emotion classification and insights
- **Deployment**: Vercel (frontend/API) + Supabase (backend services)

## Components and Interfaces

### Frontend Components

#### 1. MoodCard (Client Component)
- **Purpose**: Capture user's emotional state through text input
- **Props**: `onSaved?: () => void`
- **State**: `text: string`, `loading: boolean`
- **Behavior**: 
  - Renders textarea for mood input
  - Calls POST /api/mood on submit
  - Clears input and triggers callback on success

#### 2. TransactionForm (Client Component)
- **Purpose**: Record financial transactions with context
- **Props**: `onSaved?: () => void`
- **State**: `amount: string`, `category: string`, `note: string`, `loading: boolean`
- **Behavior**:
  - Renders form with amount input, category dropdown, note textarea
  - Validates amount is numeric
  - Calls POST /api/transactions on submit
  - Resets form on success

#### 3. Dashboard (Server/Client Hybrid)
- **Purpose**: Main application view showing mood and transaction forms plus insights
- **Composition**: Contains MoodCard, TransactionForm, InsightsPanel
- **Layout**: Responsive grid (2 columns on desktop, 1 on mobile)

#### 4. InsightsPanel (Client Component)
- **Purpose**: Trigger and display AI-generated spending insights
- **Behavior**:
  - Button to call GET /api/insights
  - Displays generated insight data
  - Shows loading state during AI processing

#### 5. CoachChat (Client Component - Future)
- **Purpose**: Conversational AI interface for financial questions
- **Props**: `userId: string`
- **Behavior**:
  - Chat interface with message history
  - Calls POST /api/ai/coach with user prompts
  - Displays AI responses with actionable steps

### API Routes

#### POST /api/mood
- **Input**: `{ text: string }`
- **Process**:
  1. Extract text from request body
  2. Call `classifyMood(text)` AI service
  3. Insert mood entry into Supabase `mood_entries` table
- **Output**: `{ data: MoodEntry }` or `{ error }`
- **Auth**: Requires valid Supabase session token

#### POST /api/transactions
- **Input**: `{ amount: number, category: string, note?: string }`
- **Process**:
  1. Extract transaction data from request body
  2. Call `generateInsight()` with transaction context
  3. Determine if transaction is impulse-driven based on AI response
  4. Insert transaction into Supabase `transactions` table
- **Output**: `{ data: Transaction }` or `{ error }`
- **Auth**: Requires valid Supabase session token

#### GET /api/insights
- **Input**: None (uses authenticated user context)
- **Process**:
  1. Fetch last 200 mood entries for user
  2. Fetch last 500 transactions for user
  3. Call `generateInsight()` with combined context
  4. Insert insight into Supabase `insights` table
- **Output**: `{ data: Insight }` or `{ error }`
- **Auth**: Requires valid Supabase session token

#### POST /api/ai/coach
- **Input**: `{ prompt: string }`
- **Process**:
  1. Extract user prompt
  2. Call `aiCoach(prompt)` service
  3. Return AI-generated response
- **Output**: `{ reply: string }`
- **Auth**: Requires valid Supabase session token

### AI Service Functions

#### classifyMood(text: string)
- **Purpose**: Analyze text to determine emotional state and impulse-spending risk
- **Implementation**:
  - System prompt: "You are BudgetBuddy's emotion classifier specialized for finance. Output strict JSON: {"mood_label":"...","mood_score":number,"reasoning":"..."}"
  - Model: GPT-4o-mini
  - Max tokens: 200
- **Output**: `{ mood_label: string, mood_score: number, reasoning: string }`
- **Mood Categories**: stress, boredom, loneliness, excitement, neutral, motivated, anxious, happy, sad, impulsive

#### generateInsight(context: string)
- **Purpose**: Analyze mood and spending patterns to produce actionable insights
- **Implementation**:
  - Prompt: "You are BudgetBuddy coach. Based on context, produce a JSON: {"title":"...","summary":"...","nudge":"...","changes":[{"category":"...","changePercent":-10}]}"
  - Model: GPT-4o-mini
  - Max tokens: 300
- **Output**: `{ title: string, summary: string, nudge: string, changes: Array<{category: string, changePercent: number}> }`

#### aiCoach(prompt: string)
- **Purpose**: Provide conversational financial guidance
- **Implementation**:
  - Direct user prompt to GPT-4o-mini
  - Max tokens: 250
  - Tone: Calm, empathetic, action-focused (1-3 sentences)
- **Output**: `string` (AI response)

## Data Models

### Database Schema (Supabase PostgreSQL)

#### mood_entries
```sql
CREATE TABLE mood_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  mood_label TEXT NOT NULL,
  mood_score INTEGER NOT NULL CHECK (mood_score >= 0 AND mood_score <= 10),
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_mood_entries_user_created ON mood_entries(user_id, created_at DESC);
```

#### transactions
```sql
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  amount DECIMAL(10, 2) NOT NULL,
  category TEXT,
  note TEXT,
  is_impulse BOOLEAN DEFAULT FALSE,
  emotion_trigger TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_transactions_user_created ON transactions(user_id, created_at DESC);
```

#### insights
```sql
CREATE TABLE insights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  insight_json JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_insights_user_created ON insights(user_id, created_at DESC);
```

#### goals (Future Enhancement)
```sql
CREATE TABLE goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  target_amount DECIMAL(10, 2) NOT NULL,
  current_amount DECIMAL(10, 2) DEFAULT 0,
  frequency TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Row Level Security Policies

```sql
-- mood_entries policies
ALTER TABLE mood_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own mood entries"
  ON mood_entries FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own mood entries"
  ON mood_entries FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- transactions policies
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own transactions"
  ON transactions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own transactions"
  ON transactions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- insights policies
ALTER TABLE insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own insights"
  ON insights FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own insights"
  ON insights FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

### TypeScript Interfaces

```typescript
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
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid authentication grants access

*For any* valid user credentials, authenticating with those credentials should result in a successful session establishment and access to the dashboard.

**Validates: Requirements 1.2**

### Property 2: Invalid authentication is rejected

*For any* invalid credentials (wrong password, non-existent user, malformed input), authentication attempts should be rejected with an appropriate error message.

**Validates: Requirements 1.3**

### Property 3: Logout clears session

*For any* authenticated user session, performing logout should terminate the session and clear all authentication tokens.

**Validates: Requirements 1.4**

### Property 4: Protected routes require authentication

*For any* protected route in the application, attempting to access it without valid authentication should result in a redirect to the login page.

**Validates: Requirements 1.5, 8.4**

### Property 5: Mood classification produces valid output

*For any* text input submitted as a mood entry, the classification should produce a mood label and a score between 0 and 10 inclusive.

**Validates: Requirements 2.1, 2.2**

### Property 6: Mood entries persist completely

*For any* mood entry with label, score, and note, after submission the database should contain a record with all fields including timestamp.

**Validates: Requirements 2.3**

### Property 7: Transaction persistence with emotional context

*For any* transaction with amount, category, and note, after submission the database should contain the transaction with impulse flag and emotional context.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4**

### Property 8: Budget adjustment constraints

*For any* generated insight with budget recommendations, all category percentage changes should not exceed 20 percent in absolute value.

**Validates: Requirements 4.4**

### Property 9: Insights contain required fields

*For any* generated insight, the output should contain title, summary, nudge, and changes array fields.

**Validates: Requirements 4.2, 4.3**

### Property 10: AI coach response format

*For any* user prompt to the AI coach, the response should be a non-empty string containing 1 to 3 actionable steps.

**Validates: Requirements 5.1, 5.2**

### Property 11: High mood scores trigger risk flagging

*For any* mood entry with score greater than 7, the user should be flagged as high-risk for impulse spending.

**Validates: Requirements 7.1**

### Property 12: High-risk users receive cooldown suggestions

*For any* user flagged as high-risk who attempts a transaction, the system should suggest a 24-hour cooldown period with alternative activities.

**Validates: Requirements 7.2, 7.3**

### Property 13: Adaptive budgeting based on mood

*For any* user with stressed or anxious mood state, spending limits should be tightened; for happy or motivated states, small treat purchases should be allowed within limits.

**Validates: Requirements 7.4, 7.5**

### Property 14: API response time for non-AI operations

*For any* API request that does not involve AI processing (database reads/writes), the response time should be less than 1 second.

**Validates: Requirements 9.2**

### Property 15: AI processing time constraint

*For any* AI classification or insight generation request, the processing should complete within 3 seconds.

**Validates: Requirements 9.3**

## Error Handling

### Error Categories

1. **Authentication Errors**
   - Invalid credentials → Return 401 with message "Invalid email or password"
   - Expired session → Return 401 with message "Session expired, please log in again"
   - Missing auth token → Return 401 with message "Authentication required"

2. **Validation Errors**
   - Invalid transaction amount → Return 400 with message "Amount must be a positive number"
   - Missing required fields → Return 400 with message "Required field missing: {field_name}"
   - Invalid mood score → Return 400 with message "Mood score must be between 0 and 10"

3. **AI Service Errors**
   - OpenAI API failure → Log error, return default values (neutral mood, score 5)
   - Timeout → Return 408 with message "AI processing timed out, please try again"
   - Rate limit exceeded → Return 429 with message "Too many requests, please wait"

4. **Database Errors**
   - Connection failure → Return 503 with message "Service temporarily unavailable"
   - Constraint violation → Return 409 with message "Data conflict, please refresh and try again"
   - Query timeout → Return 504 with message "Request timed out, please try again"

5. **Environment Configuration Errors**
   - Missing environment variables → Fail at startup with clear error message listing missing vars
   - Invalid Supabase credentials → Fail at startup with message "Invalid Supabase configuration"
   - Invalid OpenAI API key → Log warning, allow app to start but fail AI requests gracefully

### Error Handling Strategy

- **Client-side**: Display user-friendly error messages in UI, avoid exposing technical details
- **Server-side**: Log detailed error information including stack traces for debugging
- **Graceful degradation**: If AI services fail, fall back to default values rather than blocking user actions
- **Retry logic**: Implement exponential backoff for transient failures (network issues, rate limits)
- **User feedback**: Always provide loading states and clear error messages for all async operations

## Testing Strategy

### Unit Testing

Unit tests will verify specific examples, edge cases, and component behavior:

- **Component tests**: Test individual React components render correctly with various props
- **API route tests**: Test each API endpoint with valid and invalid inputs
- **AI service tests**: Test AI function calls with mocked OpenAI responses
- **Database tests**: Test Supabase client operations with test database
- **Utility function tests**: Test helper functions for data transformation and validation

**Testing Framework**: Vitest for unit tests, React Testing Library for component tests

**Key unit test cases**:
- MoodCard submits correctly with valid text
- TransactionForm validates numeric amounts
- API routes return 401 for unauthenticated requests
- classifyMood handles malformed JSON responses
- Dashboard displays empty state when no data exists

### Property-Based Testing

Property-based tests will verify universal properties hold across all inputs:

**Testing Framework**: fast-check (JavaScript property-based testing library)

**Configuration**: Each property test will run a minimum of 100 iterations with randomly generated inputs

**Property test requirements**:
- Each property-based test MUST include a comment tag: `// Feature: budgetbuddy, Property {number}: {property_text}`
- Each property-based test MUST reference the correctness property from this design document
- Each correctness property MUST be implemented by a SINGLE property-based test

**Key property-based test cases**:
- Property 5: Generate random text strings, verify mood classification always returns valid label and score 0-10
- Property 7: Generate random transactions, verify all fields persist including emotional context
- Property 8: Generate random insights, verify all budget change percentages ≤ 20%
- Property 11: Generate random mood scores, verify scores > 7 trigger high-risk flag
- Property 14: Generate random non-AI API requests, verify response time < 1s

### Integration Testing

Integration tests will verify end-to-end flows:

- Complete user journey: signup → log mood → add transaction → view insights
- Authentication flow: login → access protected route → logout → verify redirect
- Data flow: mood entry → AI classification → database storage → dashboard display
- Error scenarios: network failure → retry → success

### Test Data Strategy

- **Generators**: Create smart generators that produce valid domain data (realistic amounts, valid categories, coherent mood text)
- **Fixtures**: Maintain minimal test fixtures for common scenarios (sample users, typical transactions)
- **Mocking**: Mock external services (OpenAI API) in unit tests, use real services in integration tests with test accounts
- **Cleanup**: Ensure tests clean up database records after execution to prevent pollution

