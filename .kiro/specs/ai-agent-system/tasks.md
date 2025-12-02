# Implementation Plan: AI Agent System

This plan breaks down the AI Agent System implementation into discrete, manageable coding tasks. Each task builds incrementally on previous steps, with checkpoints to ensure tests pass before proceeding.

## Tasks

- [x] 1. Set up database schema and migrations














  - Create migration file for new tables (weekly_reports, budgets)
  - Add emotion_tag column to transactions table
  - Create database indexes for performance
  - Write SQL for database triggers (mood_insert, transaction_insert)
  - _Requirements: 1.7, 2.8, 3.8, 10.1, 10.3_



- [x] 1.1 Write unit tests for migration scripts


  - Test table creation
  - Test column additions
  - Test index creation
  - _Requirements: 12.1_


- [x] 2. Implement agent client utilities









  - Update agent/agentClient.ts with enhanced getAgentContext function
  - Add helper functions for date range calculations (last 7 days, last 30 days)
  - Add error handling utilities for agent operations
  - _Requirements: 1.2, 1.3, 3.2, 3.3_

- [x] 2.1 Write unit tests for agent client utilities


  - Test getAgentContext with various user data
  - Test date range calculations
  - Test error handling
  - _Requirements: 12.1_


- [x] 3. Implement onMoodLogged hook





  - Create agent/hooks/onMoodLogged.ts
  - Implement data retrieval (recent transactions, mood patterns)
  - Implement AI analysis with OpenAI
  - Implement insight persistence to database
  - Add error handling and logging
  - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_

- [-] 3.1 Write property test for hook data retrieval


  - **Property 1: Hook data retrieval completeness**
  - **Validates: Requirements 1.2, 1.3**

- [x] 3.2 Write property test for AI output structure



  - **Property 2: AI output structure validity**
  - **Validates: Requirements 1.4, 1.5**


- [x] 3.3 Write property test for risk indicator generation


  - **Property 3: Risk indicator generation**
  - **Validates: Requirements 1.6**

- [ ] 3.4 Write property test for hook persistence



  - **Property 5: Hook persistence completeness**
  - **Validates: Requirements 1.7**

- [x] 3.5 Write unit tests for onMoodLogged error handling



  - Test AI service failures
  - Test database failures
  - Test data validation failures
  - _Requirements: 12.1_

- [x] 4. Implement onTransactionAdded hook





  - Create agent/hooks/onTransactionAdded.ts
  - Implement recent mood retrieval
  - Implement AI emotional context analysis
  - Implement emotion tag assignment logic
  - Implement insight generation and persistence
  - Add error handling and logging
  - _Requirements: 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8_
- [ ] 4.1 Write property test for emotion tag assignment


- [ ] 4.1 Write property test for emotion tag assignment

  - **Property 4: Emotion tag assignment correctness**
  - **Validates: Requirements 2.4, 2.5, 2.6**


- [ ] 4.2 Write property test for AI output structure

  - **Property 2: AI output structure validity**
  - **Validates: Requirements 2.2, 2.3, 2.7**

- [ ] 4.3 Write property test for hook persistence
  - **Property 5: Hook persistence completeness**
  - **Validates: Requirements 2.8**

- [ ] 4.4 Write unit tests for onTransactionAdded error handling
  - Test AI service failures
  - Test database failures
  - Test edge cases (no recent moods)
  - _Requirements: 12.1_



- [ ] 5. Implement weeklySummary hook



  - Create agent/hooks/weeklySummary.ts
  - Implement 7-day data retrieval (transactions and moods)
  - Implement comprehensive AI summary generation
  - Implement weekly report persistence
  - Add batch processing support for multiple users
  - Add error handling and logging
  - _Requirements: 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

- [ ] 5.1 Write property test for weekly data retrieval
  - **Property 1: Hook data retrieval completeness**
  - **Validates: Requirements 3.2, 3.3**

- [ ] 5.2 Write property test for AI summary structure
  - **Property 2: AI output structure validity**
  - **Validates: Requirements 3.4, 3.5, 3.6, 3.7**

- [ ] 5.3 Write property test for weekly report persistence
  - **Property 5: Hook persistence completeness**
  - **Validates: Requirements 3.8**

- [ ] 5.4 Write unit tests for weeklySummary error handling
  - Test AI service failures
  - Test database failures
  - Test batch processing edge cases
  - _Requirements: 12.1_




- [ ] 6. Update agent runner with hook registration



  - Update agent/agentRunner.ts to import all three hooks
  - Ensure proper error handling in runHook function
  - Add logging for hook execution monitoring
  - _Requirements: 10.2, 10.4_

- [ ] 6.1 Write property test for webhook hook invocation
  - **Property 15: Webhook hook invocation**
  - **Validates: Requirements 10.2, 10.4**

- [ ] 6.2 Write unit tests for agent runner
  - Test hook dispatching

  - Test error handling
  - Test logging
  - _Requirements: 12.1_

- [ ] 7. Checkpoint - Ensure all agent hook tests pass








  - Ensure all tests pass, ask the user if questions arise.



- [-] 8. Implement MCP server core

  - Create mcp/server.ts with MCPServer interface
  - Implement request handling and routing
  - Implement authentication middleware (JWT validation)
  - Implement error response formatting
  - Add rate limiting (100 requests/minute per user)
  - _Requirements: 11.1, 11.3_




- [ ] 8.1 Write unit tests for MCP server core
  - Test request routing
  - Test authentication middleware
  - Test error handling
  - Test rate limiting
  - _Requirements: 12.2_

- [ ] 9. Implement transactions.list MCP tool




  - Create mcp/tools/transactions.list.ts
  - Implement filter parameter parsing and validation
  - Implement database query with all filters
  - Implement RLS-enabled Supabase client usage
  - Add error handling
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

- [ ] 9.1 Write property test for transaction filtering
  - **Property 6: Transaction list filtering correctness**
  - **Validates: Requirements 4.2, 4.3, 4.4, 4.5, 4.6**



- [ ] 9.2 Write property test for output format
  - **Property 7: Transaction list output format**
  - **Validates: Requirements 4.7**

- [ ] 9.3 Write unit tests for transactions.list
  - Test authentication
  - Test filter combinations
  - Test error cases
  - _Requirements: 12.2_


- [ ] 10. Implement transactions.add MCP tool



  - Create mcp/tools/transactions.add.ts
  - Implement input validation (amount, category)
  - Implement database insertion with RLS
  - Handle optional emotion_context parameter
  - Add error handling
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

- [ ] 10.1 Write property test for transaction validation
  - **Property 8: Transaction add validation**
  - **Validates: Requirements 5.2, 5.3**

- [ ] 10.2 Write property test for transaction persistence
  - **Property 9: Transaction add persistence**

  - **Validates: Requirements 5.4, 5.5, 5.6**

- [ ] 10.3 Write unit tests for transactions.add
  - Test authentication
  - Test validation errors
  - Test successful creation
  - _Requirements: 12.2_

- [ ] 11. Implement mood.list MCP tool



  - Create mcp/tools/mood.list.ts
  - Implement query with descending order by created_at
  - Implement limit parameter (default 10, max 100)
  - Implement optional date filtering
  - Ensure emotion classification data is included
  - Add error handling
  - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [ ] 11.1 Write property test for mood list ordering
  - **Property 10: Mood list ordering**
  - **Validates: Requirements 6.2**

- [ ] 11.2 Write property test for mood list completeness
  - **Property 11: Mood list completeness**
  - **Validates: Requirements 6.3, 6.4**

- [ ] 11.3 Write unit tests for mood.list
  - Test authentication
  - Test ordering
  - Test limit parameter
  - _Requirements: 12.2_


- [ ] 12. Implement insights.generate MCP tool


  - Create mcp/tools/insights.generate.ts
  - Implement type parameter validation (risk, summary, category)
  - Implement type-specific AI prompt generation
  - Implement AI insight generation with OpenAI
  - Add error handling
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [ ] 12.1 Write property test for insight type specificity
  - **Property 12: Insight generation type specificity**
  - **Validates: Requirements 7.2, 7.3, 7.4, 7.5**

- [ ] 12.2 Write unit tests for insights.generate
  - Test authentication
  - Test type validation
  - Test AI integration
  - _Requirements: 12.2_

- [-] 13. Implement budget.update MCP tool


  - Create mcp/tools/budget.update.ts
  - Implement input validation (amount > 0)
  - Implement upsert logic (update or insert)
  - Handle optional month parameter (default to current)
  - Add error handling
  - _Requirements: 8.1, 8.2, 8.3, 8.4_

- [ ] 13.1 Write property test for budget validation
  - **Property 13: Budget update validation**
  - **Validates: Requirements 8.2, 8.3, 8.4**

- [ ] 13.2 Write unit tests for budget.update
  - Test authentication
  - Test validation
  - Test upsert logic
  - _Requirements: 12.2_


- [ ] 14. Implement user.context MCP tool


  - Create mcp/tools/user.context.ts
  - Implement parallel data fetching (profile, mood, transactions, budget)
  - Implement risk level calculation
  - Ensure all required fields are included
  - Add error handling for missing data
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_

- [ ] 14.1 Write property test for user context completeness
  - **Property 14: User context completeness**
  - **Validates: Requirements 9.2, 9.3, 9.4, 9.5, 9.6, 9.7**

- [ ] 14.2 Write unit tests for user.context
  - Test authentication
  - Test data completeness
  - Test risk level calculation
  - _Requirements: 12.2_

- [ ] 15. Create MCP API route


  - Create app/api/mcp/route.ts
  - Implement POST handler that calls MCP server
  - Add request/response logging
  - Add CORS configuration
  - _Requirements: 4.1, 5.1, 6.1, 7.1, 8.1, 9.1_

- [ ] 15.1 Write unit tests for MCP API route
  - Test request handling
  - Test authentication
  - Test error responses
  - _Requirements: 12.2_


- [ ] 16. Checkpoint - Ensure all MCP tool tests pass


  - Ensure all tests pass, ask the user if questions arise.

- [ ] 17. Implement mood_insert webhook function


  - Create supabase/functions/mood_insert/index.ts
  - Implement payload parsing from database trigger
  - Implement agent runner invocation
  - Add retry logic with exponential backoff
  - Add error logging
  - _Requirements: 10.2_

- [ ] 17.1 Write unit tests for mood_insert webhook
  - Test payload parsing
  - Test agent runner invocation
  - Test retry logic
  - _Requirements: 12.1_
-

- [x] 18. Implement transaction_insert webhook function


  - Create supabase/functions/transaction_insert/index.ts
  - Implement payload parsing from database trigger
  - Implement agent runner invocation
  - Add retry logic with exponential backoff
  - Add error logging
  - _Requirements: 10.4_

- [ ] 18.1 Write unit tests for transaction_insert webhook
  - Test payload parsing
  - Test agent runner invocation
  - Test retry logic
  - _Requirements: 12.1_

- [ ] 19. Create webhook API routes for local development

  - Create app/api/webhooks/mood-insert/route.ts
  - Create app/api/webhooks/transaction-insert/route.ts
  - Implement authentication (service role key)
  - Call agent runner with appropriate hook type
  - _Requirements: 10.2, 10.4_

- [ ] 19.1 Write unit tests for webhook API routes
  - Test authentication
  - Test payload handling
  - Test agent runner integration
  - _Requirements: 12.1_

- [ ] 20. Implement weekly summary cron job



  - Create app/api/cron/weekly-summary/route.ts
  - Implement user batch processing
  - Call weeklySummary hook for each active user
  - Add error handling and logging
  - Implement cron authentication (Vercel cron secret)
  - _Requirements: 3.1_

- [ ] 20.1 Write unit tests for weekly summary cron
  - Test batch processing
  - Test error handling
  - Test authentication
  - _Requirements: 12.1_

- [ ] 21. Create test utilities and fixtures
  - Create __tests__/fixtures/ with sample data
  - Create __tests__/generators/ with fast-check generators
  - Create __tests__/mocks/ with mock implementations
  - Add mock Supabase client
  - Add mock OpenAI client
  - _Requirements: 12.3, 12.4_

- [ ] 22. Checkpoint - Ensure all webhook and cron tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 23. Write integration test for transactions.add tool
  - Test end-to-end flow: API call → database → webhook → hook
  - Use real test database
  - Verify transaction creation and emotion tagging
  - _Requirements: 12.5_

- [ ] 24. Write integration test for mood logging flow
  - Test end-to-end flow: mood entry → webhook → hook → insight
  - Use real test database
  - Verify insight creation
  - _Requirements: 12.5_

- [ ] 25. Create deployment documentation
  - Document environment variables required
  - Document database migration steps
  - Document webhook setup in Supabase
  - Document cron job configuration in Vercel
  - Document MCP server endpoint usage
  - Create deployment checklist

- [ ] 26. Create monitoring and logging setup
  - Add structured logging to all hooks
  - Add performance metrics tracking
  - Add error tracking integration points
  - Create alerting rule documentation
  - Document key metrics to monitor

- [ ] 27. Final checkpoint - Run full test suite
  - Ensure all tests pass, ask the user if questions arise.
