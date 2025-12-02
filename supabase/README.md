# Supabase Database Setup

This directory contains SQL migration scripts for the BudgetBuddy database schema.

## Setup Instructions

### Option 1: Using Supabase Dashboard (Recommended for Development)

1. Log in to your Supabase project dashboard at https://app.supabase.com
2. Navigate to the SQL Editor
3. Copy the contents of `migrations/001_initial_schema.sql`
4. Paste into the SQL Editor and click "Run"
5. Verify tables were created in the Table Editor

### Option 2: Using Supabase CLI

If you have the Supabase CLI installed:

```bash
# Link your project
supabase link --project-ref your-project-ref

# Apply migrations
supabase db push
```

### Option 3: Manual Execution

You can also execute the SQL directly using any PostgreSQL client connected to your Supabase database.

## Database Schema

The migration creates three main tables:

### mood_entries
- Stores user mood logs with AI-classified emotions
- Includes mood label, score (0-10), optional note, and timestamp
- Protected by Row Level Security (RLS)

### transactions
- Stores financial transactions with emotional context
- Includes amount, category, note, impulse flag, and emotion trigger
- Protected by Row Level Security (RLS)

### insights
- Stores AI-generated spending insights
- Uses JSONB for flexible insight data structure
- Protected by Row Level Security (RLS)

## Security

All tables have Row Level Security (RLS) enabled with policies that:
- Allow users to view only their own data
- Allow users to insert only their own data
- Prevent unauthorized access to other users' data

## Indexes

Performance indexes are created on all tables for efficient queries:
- `idx_mood_entries_user_created` - Optimizes mood entry queries by user and date
- `idx_transactions_user_created` - Optimizes transaction queries by user and date
- `idx_insights_user_created` - Optimizes insight queries by user and date

## Verification

After running the migration, verify:
1. All three tables exist
2. RLS is enabled on all tables
3. Policies are in place
4. Indexes are created

You can verify this in the Supabase dashboard or by running the test suite.
