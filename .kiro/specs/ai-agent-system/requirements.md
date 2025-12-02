# Requirements Document

## Introduction

This document specifies the requirements for an AI-powered agent system that extends BudgetBuddy with automated intelligence. The system will respond to user actions (mood logging, transactions) and scheduled events (weekly summaries) by generating contextual insights, detecting patterns, and providing proactive guidance. Additionally, it will expose a Model Context Protocol (MCP) server that allows external AI agents to interact with user data through structured tools.

## Glossary

- **Agent Hook**: An automated function triggered by database events or schedules that processes user data and generates AI insights
- **MCP Server**: Model Context Protocol server that exposes structured tools for AI agents to interact with the application
- **Webhook Function**: Supabase Edge Function triggered by database events (INSERT, UPDATE, DELETE)
- **Emotion Context**: The emotional state associated with a financial transaction
- **Risk Indicator**: A signal that suggests potential impulse spending or emotional financial decisions
- **Weekly Report**: An AI-generated summary of spending patterns and mood correlations over a 7-day period
- **RLS**: Row Level Security policies in Supabase that enforce user data isolation
- **Tool**: An MCP-exposed function that performs a specific operation (list, add, update, etc.)

## Requirements

### Requirement 1

**User Story:** As a user, I want the system to automatically analyze my mood entries, so that I receive immediate contextual insights about my emotional state and potential spending risks.

#### Acceptance Criteria

1. WHEN a user creates a new mood entry THEN the Agent System SHALL trigger the onMoodLogged hook within 5 seconds
2. WHEN the onMoodLogged hook executes THEN the Agent System SHALL retrieve the user's recent transactions from the last 7 days
3. WHEN the onMoodLogged hook executes THEN the Agent System SHALL retrieve the user's previous mood patterns from the last 30 days
4. WHEN the onMoodLogged hook processes mood data THEN the Agent System SHALL generate a short reaction message using AI
5. WHEN the onMoodLogged hook processes mood data THEN the Agent System SHALL generate daily emotional context using AI
6. WHEN the onMoodLogged hook detects negative mood patterns THEN the Agent System SHALL generate a potential risk indicator
7. WHEN the onMoodLogged hook completes processing THEN the Agent System SHALL persist all generated insights to the insights table

### Requirement 2

**User Story:** As a user, I want the system to automatically analyze my transactions, so that I can understand whether my purchases are driven by emotions and receive warnings about impulse spending.

#### Acceptance Criteria

1. WHEN a user creates a new transaction THEN the Agent System SHALL trigger the onTransactionAdded hook within 5 seconds
2. WHEN the onTransactionAdded hook executes THEN the Agent System SHALL categorize the spending using AI
3. WHEN the onTransactionAdded hook executes THEN the Agent System SHALL analyze the emotional context of the transaction
4. WHEN the onTransactionAdded hook detects emotional spending patterns THEN the Agent System SHALL tag the transaction as "emotional-spending"
5. WHEN the onTransactionAdded hook detects high-risk spending THEN the Agent System SHALL tag the transaction as "risk"
6. WHEN the onTransactionAdded hook detects neutral spending THEN the Agent System SHALL tag the transaction as "neutral"
7. WHEN the onTransactionAdded hook completes analysis THEN the Agent System SHALL generate a short AI insight explaining the emotional context
8. WHEN the onTransactionAdded hook completes processing THEN the Agent System SHALL persist the insight to the insights table

### Requirement 3

**User Story:** As a user, I want to receive weekly summaries of my spending and mood patterns, so that I can understand long-term correlations and improve my financial habits.

#### Acceptance Criteria

1. WHEN Sunday arrives at 00:00 UTC THEN the Agent System SHALL trigger the weeklySummary hook
2. WHEN the weeklySummary hook executes THEN the Agent System SHALL retrieve all transactions from the last 7 days
3. WHEN the weeklySummary hook executes THEN the Agent System SHALL retrieve all mood entries from the last 7 days
4. WHEN the weeklySummary hook processes weekly data THEN the Agent System SHALL generate a spending summary using AI
5. WHEN the weeklySummary hook processes weekly data THEN the Agent System SHALL generate mood-money correlations using AI
6. WHEN the weeklySummary hook processes weekly data THEN the Agent System SHALL identify emotional triggers using AI
7. WHEN the weeklySummary hook processes weekly data THEN the Agent System SHALL generate personalized recommendations using AI
8. WHEN the weeklySummary hook completes processing THEN the Agent System SHALL persist the summary to the weekly_reports table

### Requirement 4

**User Story:** As an AI agent, I want to list user transactions with flexible filters, so that I can analyze spending patterns and provide contextual advice.

#### Acceptance Criteria

1. WHEN an AI agent calls the transactions.list tool THEN the MCP Server SHALL authenticate the request using RLS
2. WHEN the transactions.list tool receives a start_date parameter THEN the MCP Server SHALL filter transactions to only those on or after the start_date
3. WHEN the transactions.list tool receives an end_date parameter THEN the MCP Server SHALL filter transactions to only those on or before the end_date
4. WHEN the transactions.list tool receives a category parameter THEN the MCP Server SHALL filter transactions to only those matching the category
5. WHEN the transactions.list tool receives min_amount and max_amount parameters THEN the MCP Server SHALL filter transactions to only those within the amount range
6. WHEN the transactions.list tool receives an emotion_tag parameter THEN the MCP Server SHALL filter transactions to only those with the matching emotion tag
7. WHEN the transactions.list tool completes THEN the MCP Server SHALL return a JSON array of transaction objects

### Requirement 5

**User Story:** As an AI agent, I want to add transactions on behalf of users, so that I can help users log expenses through conversational interfaces.

#### Acceptance Criteria

1. WHEN an AI agent calls the transactions.add tool THEN the MCP Server SHALL authenticate the request using RLS
2. WHEN the transactions.add tool receives required parameters THEN the MCP Server SHALL validate that amount is a positive number
3. WHEN the transactions.add tool receives required parameters THEN the MCP Server SHALL validate that category is a non-empty string
4. WHEN the transactions.add tool receives valid parameters THEN the MCP Server SHALL insert a new transaction into the transactions table
5. WHEN the transactions.add tool includes emotion_context THEN the MCP Server SHALL store the emotion_context with the transaction
6. WHEN the transactions.add tool completes successfully THEN the MCP Server SHALL return the created transaction object with its ID

### Requirement 6

**User Story:** As an AI agent, I want to retrieve user mood entries, so that I can understand emotional patterns and provide empathetic financial guidance.

#### Acceptance Criteria

1. WHEN an AI agent calls the mood.list tool THEN the MCP Server SHALL authenticate the request using RLS
2. WHEN the mood.list tool executes THEN the MCP Server SHALL retrieve mood entries ordered by created_at descending
3. WHEN the mood.list tool executes THEN the MCP Server SHALL include emotion classification data for each mood entry
4. WHEN the mood.list tool completes THEN the MCP Server SHALL return a JSON array of mood entry objects

### Requirement 7

**User Story:** As an AI agent, I want to generate insights on demand, so that I can provide users with real-time analysis of their financial situation.

#### Acceptance Criteria

1. WHEN an AI agent calls the insights.generate tool THEN the MCP Server SHALL authenticate the request using RLS
2. WHEN the insights.generate tool receives type "risk" THEN the MCP Server SHALL generate risk-focused insights using AI
3. WHEN the insights.generate tool receives type "summary" THEN the MCP Server SHALL generate summary insights using AI
4. WHEN the insights.generate tool receives type "category" THEN the MCP Server SHALL generate category-focused insights using AI
5. WHEN the insights.generate tool completes THEN the MCP Server SHALL return the generated insight as a JSON object

### Requirement 8

**User Story:** As an AI agent, I want to update user budgets, so that I can help users adjust their financial plans based on spending patterns.

#### Acceptance Criteria

1. WHEN an AI agent calls the budget.update tool THEN the MCP Server SHALL authenticate the request using RLS
2. WHEN the budget.update tool receives valid budget data THEN the MCP Server SHALL validate that amounts are positive numbers
3. WHEN the budget.update tool receives valid budget data THEN the MCP Server SHALL update the monthly budget table
4. WHEN the budget.update tool completes successfully THEN the MCP Server SHALL return the updated budget object

### Requirement 9

**User Story:** As an AI agent, I want to retrieve comprehensive user context, so that I can provide personalized advice based on the user's complete financial and emotional state.

#### Acceptance Criteria

1. WHEN an AI agent calls the user.context tool THEN the MCP Server SHALL authenticate the request using RLS
2. WHEN the user.context tool executes THEN the MCP Server SHALL retrieve the user profile
3. WHEN the user.context tool executes THEN the MCP Server SHALL retrieve the latest mood entry
4. WHEN the user.context tool executes THEN the MCP Server SHALL retrieve the last 10 transactions
5. WHEN the user.context tool executes THEN the MCP Server SHALL retrieve the current monthly budget
6. WHEN the user.context tool executes THEN the MCP Server SHALL calculate the current risk level
7. WHEN the user.context tool completes THEN the MCP Server SHALL return all context data as a single JSON object

### Requirement 10

**User Story:** As a system administrator, I want database webhooks to trigger agent hooks reliably, so that the system responds to user actions without manual intervention.

#### Acceptance Criteria

1. WHEN a mood_entries row is inserted THEN the Database SHALL invoke the mood_insert webhook function
2. WHEN the mood_insert webhook executes THEN the Webhook Function SHALL call the onMoodLogged agent hook with mood data
3. WHEN a transactions row is inserted THEN the Database SHALL invoke the transaction_insert webhook function
4. WHEN the transaction_insert webhook executes THEN the Webhook Function SHALL call the onTransactionAdded agent hook with transaction data
5. WHEN a webhook function fails THEN the Database SHALL retry the webhook up to 3 times with exponential backoff

### Requirement 11

**User Story:** As a system administrator, I want all agent operations to respect Row Level Security, so that user data remains isolated and secure.

#### Acceptance Criteria

1. WHEN any MCP tool executes THEN the MCP Server SHALL use a Supabase client configured with the user's authentication token
2. WHEN any agent hook accesses user data THEN the Agent System SHALL enforce RLS policies
3. WHEN an unauthenticated request reaches the MCP Server THEN the MCP Server SHALL reject the request with a 401 error
4. WHEN a user attempts to access another user's data through MCP tools THEN the MCP Server SHALL return an empty result set due to RLS

### Requirement 12

**User Story:** As a developer, I want comprehensive tests for all agent hooks and MCP tools, so that I can ensure the system behaves correctly and catch regressions early.

#### Acceptance Criteria

1. WHEN the test suite runs THEN the Test System SHALL execute unit tests for all three agent hooks
2. WHEN the test suite runs THEN the Test System SHALL execute unit tests for all six MCP tools
3. WHEN testing MCP tools THEN the Test System SHALL use mock Supabase clients to avoid database dependencies
4. WHEN testing agent hooks THEN the Test System SHALL use mock AI responses to ensure deterministic behavior
5. WHEN the test suite runs THEN the Test System SHALL execute an integration test for the transactions.add tool with a real database connection
