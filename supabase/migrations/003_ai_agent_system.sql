-- Migration: AI Agent System
-- Description: Adds tables, columns, indexes, and triggers for the AI agent system
-- Requirements: 1.7, 2.8, 3.8, 10.1, 10.3

-- ============================================================================
-- 1. Create weekly_reports table
-- ============================================================================

CREATE TABLE IF NOT EXISTS weekly_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  week_start_date DATE NOT NULL,
  week_end_date DATE NOT NULL,
  report_json JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_user_week UNIQUE(user_id, week_start_date)
);

-- Enable RLS on weekly_reports
ALTER TABLE weekly_reports ENABLE ROW LEVEL SECURITY;

-- RLS Policies for weekly_reports
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'weekly_reports' AND policyname = 'Users can view their own weekly reports'
  ) THEN
    CREATE POLICY "Users can view their own weekly reports"
      ON weekly_reports FOR SELECT
      USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'weekly_reports' AND policyname = 'Users can insert their own weekly reports'
  ) THEN
    CREATE POLICY "Users can insert their own weekly reports"
      ON weekly_reports FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- ============================================================================
-- 2. Create budgets table
-- ============================================================================

CREATE TABLE IF NOT EXISTS budgets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category VARCHAR(100) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
  month DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_user_category_month UNIQUE(user_id, category, month)
);

-- Enable RLS on budgets
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;

-- RLS Policies for budgets
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'budgets' AND policyname = 'Users can view their own budgets'
  ) THEN
    CREATE POLICY "Users can view their own budgets"
      ON budgets FOR SELECT
      USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'budgets' AND policyname = 'Users can insert their own budgets'
  ) THEN
    CREATE POLICY "Users can insert their own budgets"
      ON budgets FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'budgets' AND policyname = 'Users can update their own budgets'
  ) THEN
    CREATE POLICY "Users can update their own budgets"
      ON budgets FOR UPDATE
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- ============================================================================
-- 3. Add emotion_tag column to transactions table
-- ============================================================================

-- Add emotion_tag column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'transactions' AND column_name = 'emotion_tag'
  ) THEN
    ALTER TABLE transactions ADD COLUMN emotion_tag VARCHAR(50);
  END IF;
END $$;

-- ============================================================================
-- 4. Create database indexes for performance
-- ============================================================================

-- Index for weekly_reports queries
CREATE INDEX IF NOT EXISTS idx_weekly_reports_user_date 
  ON weekly_reports(user_id, week_start_date DESC);

-- Index for budgets queries
CREATE INDEX IF NOT EXISTS idx_budgets_user_month 
  ON budgets(user_id, month DESC);

-- Index for transactions with emotion tags
CREATE INDEX IF NOT EXISTS idx_transactions_emotion_tag 
  ON transactions(user_id, emotion_tag) 
  WHERE emotion_tag IS NOT NULL;

-- Index for insights queries (if not already exists)
CREATE INDEX IF NOT EXISTS idx_insights_user_date 
  ON insights(user_id, created_at DESC);

-- ============================================================================
-- 5. Create database triggers for webhooks
-- ============================================================================

-- Function to notify mood_insert webhook
CREATE OR REPLACE FUNCTION notify_mood_insert()
RETURNS TRIGGER AS $$
BEGIN
  -- Note: This requires the http extension and proper configuration
  -- The actual webhook URL should be configured via environment variables
  -- For now, this is a placeholder that logs the event
  RAISE NOTICE 'Mood inserted for user %: %', NEW.user_id, NEW.id;
  
  -- In production, this would call:
  -- PERFORM net.http_post(
  --   url := current_setting('app.webhook_url') || '/mood_insert',
  --   headers := jsonb_build_object(
  --     'Content-Type', 'application/json',
  --     'Authorization', 'Bearer ' || current_setting('app.service_role_key')
  --   ),
  --   body := jsonb_build_object(
  --     'type', 'INSERT',
  --     'table', 'mood_entries',
  --     'record', row_to_json(NEW)
  --   )
  -- );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for mood_entries
DROP TRIGGER IF EXISTS mood_insert_trigger ON mood_entries;
CREATE TRIGGER mood_insert_trigger
AFTER INSERT ON mood_entries
FOR EACH ROW
EXECUTE FUNCTION notify_mood_insert();

-- Function to notify transaction_insert webhook
CREATE OR REPLACE FUNCTION notify_transaction_insert()
RETURNS TRIGGER AS $$
BEGIN
  -- Note: This requires the http extension and proper configuration
  -- The actual webhook URL should be configured via environment variables
  -- For now, this is a placeholder that logs the event
  RAISE NOTICE 'Transaction inserted for user %: %', NEW.user_id, NEW.id;
  
  -- In production, this would call:
  -- PERFORM net.http_post(
  --   url := current_setting('app.webhook_url') || '/transaction_insert',
  --   headers := jsonb_build_object(
  --     'Content-Type', 'application/json',
  --     'Authorization', 'Bearer ' || current_setting('app.service_role_key')
  --   ),
  --   body := jsonb_build_object(
  --     'type', 'INSERT',
  --     'table', 'transactions',
  --     'record', row_to_json(NEW)
  --   )
  -- );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for transactions
DROP TRIGGER IF EXISTS transaction_insert_trigger ON transactions;
CREATE TRIGGER transaction_insert_trigger
AFTER INSERT ON transactions
FOR EACH ROW
EXECUTE FUNCTION notify_transaction_insert();

-- ============================================================================
-- 6. Add updated_at trigger for budgets table
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_budgets_updated_at ON budgets;
CREATE TRIGGER update_budgets_updated_at
BEFORE UPDATE ON budgets
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();
