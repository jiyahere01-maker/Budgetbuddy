-- Transaction History Module Database Extensions
-- This migration adds support for mood tracking, soft deletes, and enhanced filtering

-- Add mood column to transactions table
ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS mood TEXT;

-- Add deleted_at column for soft delete support
ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- Create indexes for filtering and sorting

-- Index for category filtering
CREATE INDEX IF NOT EXISTS idx_transactions_category 
  ON transactions(user_id, category) 
  WHERE deleted_at IS NULL;

-- Index for amount filtering and sorting
CREATE INDEX IF NOT EXISTS idx_transactions_amount 
  ON transactions(user_id, amount) 
  WHERE deleted_at IS NULL;

-- Index for date filtering (using created_at)
CREATE INDEX IF NOT EXISTS idx_transactions_created_date 
  ON transactions(user_id, DATE(created_at)) 
  WHERE deleted_at IS NULL;

-- Partial index for soft delete queries (only non-deleted records)
CREATE INDEX IF NOT EXISTS idx_transactions_not_deleted 
  ON transactions(user_id, created_at DESC) 
  WHERE deleted_at IS NULL;

-- Drop existing UPDATE and DELETE policies if they exist
DROP POLICY IF EXISTS "Users can update own transactions" ON transactions;
DROP POLICY IF EXISTS "Users can delete own transactions" ON transactions;

-- Add UPDATE RLS policy for transactions
CREATE POLICY "Users can update own transactions"
  ON transactions FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Add DELETE RLS policy for transactions
CREATE POLICY "Users can delete own transactions"
  ON transactions FOR DELETE
  USING (auth.uid() = user_id);

-- Add comment to document the soft delete pattern
COMMENT ON COLUMN transactions.deleted_at IS 'Timestamp when transaction was soft deleted. NULL means not deleted.';
COMMENT ON COLUMN transactions.mood IS 'Mood label associated with the transaction (e.g., happy, sad, stress).';
