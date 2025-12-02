# Implementation Plan

- [x] 1. Initialize Next.js project and configure environment




  - Create Next.js 15 app with TypeScript and App Router
  - Install dependencies: @supabase/supabase-js, openai, tailwindcss, fast-check, vitest
  - Set up environment variables structure (.env.example and .env.local)
  - Configure Tailwind CSS and PostCSS
  - _Requirements: 10.1, 10.2, 10.3_

- [x] 1.1 Write unit tests for environment validation

  - Test missing environment variables are detected
  - Test invalid configuration fails gracefully
  - _Requirements: 10.1, 10.5_


- [x] 2. Set up Supabase database schema and security




  - Create mood_entries table with proper columns and indexes
  - Create transactions table with proper columns and indexes
  - Create insights table with proper columns and indexes
  - Implement Row Level Security policies for all tables
  - _Requirements: 8.2_

- [x] 2.1 Write unit tests for database schema


  - Test RLS policies prevent unauthorized access
  - Test indexes exist for performance
  - _Requirements: 8.2_


- [x] 3. Implement Supabase client and authentication utilities




  - Create lib/supabaseClient.ts with configured Supabase client
  - Set up authentication helper functions
  - Implement session management utilities
  - _Requirements: 1.1, 8.1_

- [x] 3.1 Write property test for authentication flow


  - **Property 1: Valid authentication grants access**
  - **Validates: Requirements 1.2**

- [x] 3.2 Write property test for invalid authentication


  - **Property 2: Invalid authentication is rejected**
  - **Validates: Requirements 1.3**

- [x] 3.3 Write property test for logout


  - **Property 3: Logout clears session**
  - **Validates: Requirements 1.4**


- [x] 4. Create AI service functions





  - Implement lib/ai.ts with OpenAI client configuration
  - Create classifyMood(text: string) function with proper prompt engineering
  - Create generateInsight(context: string) function
  - Create aiCoach(prompt: string) function
  - Add error handling and fallback logic for AI failures
  - _Requirements: 2.1, 2.2, 4.1, 4.2, 5.1_

- [x] 4.1 Write property test for mood classification






  - **Property 5: Mood classification produces valid output**
  - **Validates: Requirements 2.1, 2.2**
-

- [x] 4.2 Write property test for AI processing time





  - **Property 15: AI processing time constraint**
  - **Validates: Requirements 9.3**


- [x] 4.3 Write unit tests for AI error handling





  - Test malformed JSON responses default to neutral mood
  - Test API failures are logged and handled gracefully
  - _Requirements: 2.5_

- [x] 5. Implement TypeScript type definitions





  - Create types/index.ts with MoodEntry, Transaction, Insight interfaces
  - Add type exports for API responses
  - _Requirements: All_


- [x] 6. Build API route for mood logging




  - Create app/api/mood/route.ts with POST handler
  - Implement authentication validation
  - Call classifyMood AI service
  - Persist mood entry to database
  - Return mood entry data or error
  - _Requirements: 2.1, 2.2, 2.3_

- [x] 6.1 Write property test for mood persistence


  - **Property 6: Mood entries persist completely**
  - **Validates: Requirements 2.3**

- [x] 6.2 Write property test for API authentication

  - **Property 4: Protected routes require authentication**
  - **Validates: Requirements 1.5, 8.4**

- [x] 6.3 Write unit tests for mood API edge cases


  - Test empty text input handling
  - Test very long text input handling
  - _Requirements: 2.1_


- [x] 7. Build API route for transactions




  - Create app/api/transactions/route.ts with POST handler
  - Implement authentication validation
  - Call generateInsight to analyze transaction context
  - Determine impulse flag based on AI response
  - Persist transaction to database
  - Return transaction data or error
  - _Requirements: 3.1, 3.2, 3.3, 3.4_

- [x] 7.1 Write property test for transaction persistence


  - **Property 7: Transaction persistence with emotional context**
  - **Validates: Requirements 3.1, 3.2, 3.3, 3.4**

- [x] 7.2 Write unit tests for transaction validation


  - Test negative amounts are rejected
  - Test missing required fields are rejected
  - _Requirements: 3.1_

- [x] 8. Build API route for insights generation





  - Create app/api/insights/route.ts with GET handler
  - Implement authentication validation
  - Fetch recent mood entries (last 200) for authenticated user
  - Fetch recent transactions (last 500) for authenticated user
  - Call generateInsight with combined context
  - Persist insight to database
  - Return insight data or error
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 8.1 Write property test for budget adjustment constraints


  - **Property 8: Budget adjustment constraints**
  - **Validates: Requirements 4.4**

- [x] 8.2 Write property test for insight structure


  - **Property 9: Insights contain required fields**
  - **Validates: Requirements 4.2, 4.3**

- [x] 9. Build API route for AI coach





  - Create app/api/ai/coach/route.ts with POST handler
  - Implement authentication validation
  - Call aiCoach service with user prompt
  - Return AI response
  - _Requirements: 5.1, 5.2, 5.4, 5.5_

- [x] 9.1 Write property test for coach response format






  - **Property 10: AI coach response format**
  - **Validates: Requirements 5.1, 5.2**



- [x] 9.2 Write unit tests for coach edge cases





  - Test empty prompt handling
  - Test very long prompt handling
  - _Requirements: 5.1_
-

- [x] 10. Create MoodCard client component


  - Create app/_components/MoodCard.tsx




  - Implement textarea for mood input
  - Add submit button with loading state
  - Call POST /api/mood on submit
  - Clear input and trigger onSaved callback on success
  - Display error messages if API call fails
  - _Requirements: 2.1, 6.1_





- [x] 10.1 Write unit tests for MoodCard component










  - Test component renders correctly
  - Test form submission with valid input
  - Test loading state during submission
  - _Requirements: 2.1, 6.1_


- [x] 11. Create TransactionForm client component












- [ ] 11. Create TransactionForm client component

  - Create app/_components/TransactionForm.tsx
  - Implement amount input with numeric validation
  - Add category dropdown with predefined options
  - Add note textarea
  - Add submit button with loading state
  - Call POST /api/transactions on submit
  - Clear form and trigger onSaved callback on success
  - Display error messages if API call fails
  - _Requirements: 3.1, 6.1_

- [x] 11.1 Write unit tests for TransactionForm component



  - Test component renders correctly
  - Test amount validation rejects non-numeric input
  - Test form submission with valid input
  - _Requirements: 3.1_

- [x] 12. Create InsightsPanel client component





  - Create InsightsPanel component in dashboard page
  - Add button to trigger insight generation
  - Call GET /api/insights on button click
  - Display loading state during generation
  - Display insight data (title, summary, nudge, changes)
  - Handle and display errors
  - _Requirements: 4.1, 6.4_

- [x] 12.1 Write unit tests for InsightsPanel component


  - Test component renders correctly
  - Test insight generation trigger
  - Test insight data display
  - _Requirements: 4.1, 6.4_


- [x] 13. Build Dashboard page




  - Create app/dashboard/page.tsx
  - Implement responsive grid layout (2 columns desktop, 1 mobile)
  - Add MoodCard component
  - Add TransactionForm component
  - Add InsightsPanel component
  - Implement data refresh on form submissions
  - _Requirements: 6.1, 6.2, 6.3, 6.5_

- [x] 13.1 Write unit tests for Dashboard layout


  - Test responsive grid renders correctly
  - Test all components are present
  - _Requirements: 6.1_


- [x] 14. Implement high-risk mood detection and intervention




  - Add logic to flag users with mood score > 7 as high-risk
  - Implement cooldown suggestion mechanism




  - Add alternative activity suggestions
  - _Requirements: 7.1, 7.2, 7.3_

- [x] 14.1 Write property test for high-risk flagging





  - **Property 11: High mood scores trigger risk flagging**

  - **Validates: Requirements 7.1**



- [x] 14.2 Write property test for cooldown suggestions


  - **Property 12: High-risk users receive cooldown suggestions**
  - **Validates: Requirements 7.2, 7.3**

- [x] 15. Implement adaptive budgeting logic






  - Add budget adjustment logic based on mood states
  - Tighten limits for stressed/anxious moods
  - Allow treat purchases for happy/motivated moods
  - _Requirements: 7.4, 7.5_


- [x] 15.1 Write property test for adaptive budgeting


  - **Property 13: Adaptive budgeting based on mood**
  - **Validates: Requirements 7.4, 7.5**
-

- [x] 16. Create root landing page




  - Create app/page.tsx with welcome content
  - Add navigation link to dashboard
  - Implement mobile-first responsive design
  - _Requirements: 9.1_

- [x] 16.1 Write unit tests for landing page









  - Test page renders correctly
  - Test navigation link works
  - _Requirements: 9.1_
-

- [x] 17. Implement authentication UI




  - Create login/signup page components
  - Integrate Supabase Auth UI or custom forms
  - Add protected route middleware
  - Implement redirect logic for unauthenticated users
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 17.1 Write integration tests for authentication flow


  - Test complete signup → login → access dashboard → logout flow
  - Test protected route redirects work
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_


- [x] 18. Add comprehensive error handling




  - Implement error boundaries for React components
  - Add try-catch blocks in all API routes
  - Create user-friendly error messages
  - Add server-side error logging
  - _Requirements: All error handling requirements_

- [x] 18.1 Write unit tests for error scenarios


  - Test database connection failures
  - Test AI service failures
  - Test validation errors
  - _Requirements: All error handling requirements_
-

- [x] 19. Optimize performance









  - Add loading states to all async operations
  - Implement request caching where appropriate
  - Optimize database queries with proper indexes
  - Add timeout handling for AI requests
  - _Requirements: 9.2, 9.3, 9.4_

- [x] 19.1 Write property test for API response times


  - **Property 14: API response time for non-AI operations**
  - **Validates: Requirements 9.2**


- [x] 20. Final checkpoint - Ensure all tests pass








  - Ensure all tests pass, ask the user if questions arise.

- [x] 21. Create deployment documentation






  - Document environment variable setup
  - Create Supabase setup instructions with SQL scripts
  - Add Vercel deployment guide
  - Document testing procedures
  - _Requirements: 10.1, 10.2, 10.3_
