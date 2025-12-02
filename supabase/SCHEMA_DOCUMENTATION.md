# BudgetBuddy Database Schema Documentation

## Overview

This document describes the complete database schema for BudgetBuddy, including tables, relationships, security policies, and indexes.

## Tables

### mood_entries

Stores user mood logs with AI-classified emotions and impulse-spending risk scores.

**Columns:**
- `id` (UUID, PRIMARY KEY) - Unique identifier, auto-generated
- `user_id` (UUID, NOT NULL, FOREIGN KEY) - References auth.users(id), CASCADE delete
- `mood_label` (TEXT, NOT NULL) - AI-classified mood (e.g., "stress", "happy", "anxious")
- `mood_score` (INTEGER, NOT NULL) - Impulse-spending risk score (0-10), CHECK constraint
- `note` (TEXT, NULLABLE) - User's original mood text input
- `created_at` (TIMESTAMPTZ, NOT NULL) - Timestamp, defaults to NOW()

**Indexes:**
- `idx_mood_entries_user_created` on (user_id, created_at DESC) - Optimizes user queries

**Constraints:**
- `mood_score >= 0 AND mood_score <= 10` - Ensures valid risk score range

### transactions

Stores financial transactions with emotional context and impulse flags.

**Columns:**
- `id` (UUID, PRIMARY KEY) - Unique identifier, auto-generated
- `user_id` (UUID, NOT NULL, FOREIGN KEY) - References auth.users(id), CASCADE delete
- `amount` (DECIMAL(10, 2), NOT NULL) - Transaction amount
- `category` (TEXT, NULLABLE) - Transaction category (e.g., "food", "entertainment")
- `note` (TEXT, NULLABLE) - User's transaction note
- `is_impulse` (BOOLEAN, DEFAULT FALSE) - AI-determined impulse purchase flag
- `emotion_trigger` (TEXT, NULLABLE) - Detected emotional trigger for the transaction
- `created_at` (TIMESTAMPTZ, NOT NULL) - Timestamp, defaults to NOW()

**Indexes:**
- `idx_transactions_user_created` on (user_id, created_at DESC) - Optimizes user queries

### insights

Stores AI-generated spending insights and budget recommendations.

**Columns:**
- `id` (UUID, PRIMARY KEY) - Unique identifier, auto-generated
- `user_id` (UUID, NOT NULL, FOREIGN KEY) - References auth.users(id), CASCADE delete
- `insight_json` (JSONB, NOT NULL) - Structured insight data (see format below)
- `created_at` (TIMESTAMPTZ, NOT NULL) - Timestamp, defaults to NOW()

**Indexes:**
- `idx_insights_user_created` on (user_id, created_at DESC) - Optimizes user queries

**insight_json Format:**
```json
{
  "title": "Insight title",
  "summary": "Analysis of spending patterns",
  "nudge": "Actionable recommendation",
  "changes": [
    {
      "category": "category_name",
      "changePercent": -10
    }
  ]
}
```

## Row Level Security (RLS)

All tables have RLS enabled to ensure users can only access their own data.

### mood_entries Policies

1. **"Users can view own mood entries"** (SELECT)
   - `USING (auth.uid() = user_id)`
   - Users can only SELECT their own mood entries

2. **"Users can insert own mood entries"** (INSERT)
   - `WITH CHECK (auth.uid() = user_id)`
   - Users can only INSERT mood entries with their own user_id

### transactions Policies

1. **"Users can view own transactions"** (SELECT)
   - `USING (auth.uid() = user_id)`
   - Users can only SELECT their own transactions

2. **"Users can insert own transactions"** (INSERT)
   - `WITH CHECK (auth.uid() = user_id)`
   - Users can only INSERT transactions with their own user_id

### insights Policies

1. **"Users can view own insights"** (SELECT)
   - `USING (auth.uid() = user_id)`
   - Users can only SELECT their own insights

2. **"Users can insert own insights"** (INSERT)
   - `WITH CHECK (auth.uid() = user_id)`
   - Users can only INSERT insights with their own user_id

## Security Considerations

1. **Authentication Required**: All RLS policies require `auth.uid()` to be set, meaning users must be authenticated
2. **Data Isolation**: Users cannot access other users' data through any query
3. **Service Role Bypass**: API routes using the service role key bypass RLS for administrative operations
4. **Cascade Deletion**: When a user is deleted, all their data is automatically removed

## Performance Optimization

All tables have composite indexes on `(user_id, created_at DESC)` to optimize:
- Fetching recent entries for a specific user
- Pagination queries
- Dashboard data loading

## Data Types

- **UUID**: Used for all IDs for better distribution and security
- **TIMESTAMPTZ**: Timezone-aware timestamps for global users
- **DECIMAL(10, 2)**: Precise monetary values up to 99,999,999.99
- **JSONB**: Flexible structured data with indexing support
- **TEXT**: Variable-length strings without arbitrary limits

## Migration History

- **001_initial_schema.sql** - Initial schema creation with all tables, indexes, and RLS policies

## Testing

The schema is validated by unit tests in `lib/supabaseClient.test.ts`:
- Table structure verification
- RLS policy enforcement
- Index existence
- Data constraint validation
- JSONB support

Run tests with: `npm run test:unit -- lib/supabaseClient.test.ts`

## Verification

After applying the schema, run the verification queries in `supabase/verify-schema.sql` to confirm:
- All tables exist
- RLS is enabled
- Policies are in place
- Indexes are created
- Constraints are enforced
