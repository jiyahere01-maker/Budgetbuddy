# Database Migrations

## Overview

This directory contains SQL migration files for the BudgetBuddy database schema.

## Migration Files

### 001_initial_schema.sql
Initial database schema including:
- `mood_entries` table
- `transactions` table
- `insights` table
- Row Level Security (RLS) policies
- Indexes for performance

### 002_transaction_history_extensions.sql
Transaction History Module extensions including:
- `mood` column added to transactions table
- `deleted_at` column for soft delete support
- Additional indexes for filtering and sorting (category, amount, date)
- Partial index for soft delete queries
- UPDATE and DELETE RLS policies for transactions

## Applying Migrations

### Using Supabase CLI

If you have the Supabase CLI installed:

```bash
# Apply all migrations
supabase db push

# Or apply a specific migration
supabase db execute --file supabase/migrations/002_transaction_history_extensions.sql
```

### Using Supabase Dashboard

1. Go to your Supabase project dashboard
2. Navigate to the SQL Editor
3. Copy the contents of the migration file
4. Paste and execute the SQL

### Manual Application

You can also apply migrations manually by connecting to your PostgreSQL database and running the SQL files in order.

## Testing

Property-based tests for the schema extensions are located in:
- `supabase/migrations/002_transaction_history_extensions.test.ts`

Run tests with:
```bash
npm run test -- supabase/migrations/002_transaction_history_extensions.test.ts --run
```

## Migration Order

Migrations must be applied in numerical order:
1. 001_initial_schema.sql
2. 002_transaction_history_extensions.sql

## Rollback

To rollback the transaction history extensions:

```sql
-- Remove RLS policies
DROP POLICY IF EXISTS "Users can update own transactions" ON transactions;
DROP POLICY IF EXISTS "Users can delete own transactions" ON transactions;

-- Remove indexes
DROP INDEX IF EXISTS idx_transactions_category;
DROP INDEX IF EXISTS idx_transactions_amount;
DROP INDEX IF EXISTS idx_transactions_created_date;
DROP INDEX IF EXISTS idx_transactions_not_deleted;

-- Remove columns (WARNING: This will delete data)
ALTER TABLE transactions DROP COLUMN IF EXISTS mood;
ALTER TABLE transactions DROP COLUMN IF EXISTS deleted_at;
```

## Notes

- The `deleted_at` column implements soft delete functionality
- Soft-deleted records remain in the database but are excluded from queries using `WHERE deleted_at IS NULL`
- All indexes include the `WHERE deleted_at IS NULL` clause for optimal performance
- The `mood` column stores mood labels as text (e.g., 'happy', 'sad', 'stress')
