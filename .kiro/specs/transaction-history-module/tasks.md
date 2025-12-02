# Implementation Plan

- [x] 1. Create utility functions for formatting





  - Create lib/formatters.ts with formatAmount, formatDate, and emotionToEmoji functions
  - Implement safe default values for invalid inputs
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 12.1, 12.2, 12.3, 12.4_

- [x] 1.1 Write property test for utility function safety


  - **Property 31: Utility function safety**
  - **Validates: Requirements 12.4**

- [x] 1.2 Write unit tests for formatAmount

  - Test positive, negative, zero, and large numbers
  - Test locale-aware formatting
  - _Requirements: 9.1, 9.3_


- [ ] 1.3 Write unit tests for formatDate
  - Test ISO strings, Date objects, invalid dates
  - Test short and long formats
  - _Requirements: 9.2, 9.4_


- [ ] 1.4 Write unit tests for emotionToEmoji
  - Test known moods, unknown moods, null, undefined
  - _Requirements: 8.1, 8.3_


- [x] 2. Extend database schema for transaction history features




  - Add mood column to transactions table
  - Add deleted_at column for soft delete support
  - Create indexes for filtering and sorting (category, amount, date)
  - Create partial index for soft delete queries
  - Add UPDATE and DELETE RLS policies for transactions
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [x] 2.1 Write property test for mood field persistence


  - **Property 27: Mood field persistence**
  - **Validates: Requirements 11.1**

- [x] 2.2 Write property test for note field persistence

  - **Property 28: Note field persistence**
  - **Validates: Requirements 11.2**

- [x] 2.3 Write property test for soft delete marking

  - **Property 29: Soft delete marking**
  - **Validates: Requirements 11.4**

- [x] 2.4 Write property test for soft delete exclusion

  - **Property 30: Soft delete exclusion**
  - **Validates: Requirements 11.5**


- [x] 3. Extend TypeScript types for transaction history




  - Add mood and deleted_at fields to Transaction type
  - Create TransactionFilters type
  - Create TransactionSort type
  - Create PaginationParams type
  - Create TransactionListResponse type
  - Create TransactionUpdateRequest type
  - Create TransactionDeleteRequest type
  - _Requirements: All_

- [x] 4. Implement GET /api/transactions with filtering and pagination





  - Create GET handler in app/api/transactions/route.ts
  - Implement authentication validation
  - Parse and validate query parameters (limit, offset, dates, category, amounts, search, sort)
  - Build Supabase query with filters
  - Apply sorting (date, amount, category)
  - Apply pagination (limit/offset)
  - Exclude soft-deleted transactions (deleted_at IS NULL)
  - Return transactions array and total count
  - _Requirements: 2.2, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 11.5_

- [x] 4.1 Write property test for user data isolation


  - **Property 3: User data isolation**
  - **Validates: Requirements 2.2**

- [x] 4.2 Write property test for date range filtering


  - **Property 6: Date range filtering**
  - **Validates: Requirements 3.1**

- [x] 4.3 Write property test for category filtering

  - **Property 7: Category filtering**
  - **Validates: Requirements 3.2**

- [x] 4.4 Write property test for amount range filtering

  - **Property 8: Amount range filtering**
  - **Validates: Requirements 3.3**

- [x] 4.5 Write property test for search text filtering


  - **Property 9: Search text filtering**
  - **Validates: Requirements 3.4**

- [x] 4.6 Write property test for multiple filter composition

  - **Property 10: Multiple filter composition**
  - **Validates: Requirements 3.5**

- [x] 4.7 Write property test for date sort descending


  - **Property 11: Date sort descending**
  - **Validates: Requirements 4.1**

- [x] 4.8 Write property test for date sort ascending

  - **Property 12: Date sort ascending**
  - **Validates: Requirements 4.2**

- [x] 4.9 Write property test for amount sort descending

  - **Property 13: Amount sort descending**
  - **Validates: Requirements 4.3**

- [x] 4.10 Write property test for amount sort ascending

  - **Property 14: Amount sort ascending**
  - **Validates: Requirements 4.4**

- [x] 4.11 Write property test for category sort alphabetical

  - **Property 15: Category sort alphabetical**
  - **Validates: Requirements 4.5**

- [x] 4.12 Write property test for pagination enforcement


  - **Property 16: Pagination enforcement**
  - **Validates: Requirements 5.1**

- [x] 4.13 Write unit tests for GET /api/transactions edge cases


  - Test unauthenticated requests return 401
  - Test invalid query parameters return 400
  - Test empty result set returns empty array
  - _Requirements: 2.4, 2.5_



- [x] 5. Implement PUT /api/transactions/update



  - Create app/api/transactions/update/route.ts with PUT handler
  - Implement authentication validation
  - Parse and validate request body (id, amount, category, note)
  - Validate transaction ID is UUID
  - Validate at least one field to update
  - Validate amount if provided (positive number)
  - Verify transaction belongs to authenticated user
  - Update transaction in database
  - Return updated transaction
  - _Requirements: 6.4_

- [x] 5.1 Write property test for transaction update persistence


  - **Property 18: Transaction update persistence**
  - **Validates: Requirements 6.4**

- [x] 5.2 Write unit tests for PUT /api/transactions/update


  - Test unauthenticated requests return 401
  - Test invalid transaction ID returns 400
  - Test updating another user's transaction returns 403
  - Test invalid amount returns 400
  - _Requirements: 6.4_


- [x] 6. Implement DELETE /api/transactions/delete



  - Create app/api/transactions/delete/route.ts with DELETE handler
  - Implement authentication validation
  - Parse and validate request body (id, hard flag)
  - Validate transaction ID is UUID
  - Verify transaction belongs to authenticated user
  - If hard delete: permanently remove from database
  - If soft delete: set deleted_at to current timestamp
  - Return success confirmation
  - _Requirements: 7.3, 11.4_

- [x] 6.1 Write property test for transaction deletion


  - **Property 19: Transaction deletion**
  - **Validates: Requirements 7.3**


- [-] 6.2 Write unit tests for DELETE /api/transactions/delete

  - Test unauthenticated requests return 401
  - Test invalid transaction ID returns 400
  - Test deleting another user's transaction returns 403
  - Test soft delete sets deleted_at
  - Test hard delete removes record
  - _Requirements: 7.3, 11.4_


- [x] 7. Create RecentTransactions component




  - Create app/_components/RecentTransactions.tsx
  - Implement client component with useState and useEffect
  - Fetch last 5 transactions via GET /api/transactions?limit=5
  - Display transactions in card/list format
  - Show amount (formatted), category, date (formatted), mood emoji, note
  - Display loading skeleton during fetch
  - Display empty state if no transactions
  - Handle errors gracefully
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 7.1 Write property test for recent transactions limit


  - **Property 1: Recent transactions limit**
  - **Validates: Requirements 1.2, 1.5**


- [x] 7.2 Write property test for transaction display completeness

  - **Property 2: Transaction display completeness**
  - **Validates: Requirements 1.3**

- [x] 7.3 Write unit tests for RecentTransactions component


  - Test component renders with 0, 1, 3, and 5 transactions
  - Test loading state displays skeleton
  - Test empty state displays message
  - Test error state displays error message
  - _Requirements: 1.1, 1.2, 1.4, 1.5_


- [x] 8. Add RecentTransactions to Dashboard



  - Update app/dashboard/page.tsx to include RecentTransactions component
  - Position below existing MoodCard and TransactionForm
  - Pass refresh callback to TransactionForm to update RecentTransactions
  - _Requirements: 1.1, 6.5_


- [x] 9. Create FilterPanel component




  - Create app/_components/FilterPanel.tsx
  - Implement client component with filter state
  - Add date range picker (start/end dates)
  - Add category dropdown (fetch unique categories from API)
  - Add amount range slider (min/max)
  - Add search input with debounce (300ms)
  - Emit filter changes via onFilterChange callback
  - _Requirements: 3.1, 3.2, 3.3, 3.4_

- [x] 9.1 Write unit tests for FilterPanel component


  - Test all filter controls render correctly
  - Test filter state updates correctly
  - Test debounced search input
  - _Requirements: 3.1, 3.2, 3.3, 3.4_

- [x] 10. Create TransactionTable component





  - Create app/_components/TransactionTable.tsx
  - Implement client component displaying transactions in table
  - Add columns: Date, Category, Amount, Mood Emoji, Note, Actions
  - Format dates using formatDate utility
  - Format amounts using formatAmount utility
  - Display mood emojis using emotionToEmoji utility
  - Add edit icon button (calls onEdit callback)
  - Add delete icon button (calls onDelete callback)
  - Implement responsive layout (table on desktop, cards on mobile)
  - _Requirements: 2.3, 8.1, 8.3, 9.1, 9.2_

- [x] 10.1 Write property test for table structure completeness


  - **Property 4: Table structure completeness**
  - **Validates: Requirements 2.3**



- [x] 10.2 Write property test for mood to emoji mapping

  - **Property 21: Mood to emoji mapping**


  - **Validates: Requirements 8.1**


- [ ] 10.3 Write property test for emoji mapping consistency
  - **Property 22: Emoji mapping consistency**
  - **Validates: Requirements 8.3**




- [x] 10.4 Write property test for amount formatting


  - **Property 23: Amount formatting**
  - **Validates: Requirements 9.1**




- [x] 10.5 Write property test for date formatting

  - **Property 24: Date formatting**
  - **Validates: Requirements 9.2**

- [ ] 10.6 Write property test for date formatting consistency
  - **Property 26: Date formatting consistency**
  - **Validates: Requirements 9.4**


- [x] 10.7 Write unit tests for TransactionTable component

  - Test table renders with transactions
  - Test responsive layout on mobile

  - Test edit and delete buttons trigger callbacks
  - _Requirements: 2.3, 13.1, 13.2_

- [ ] 11. Create EditTransactionModal component





  - Create app/_components/EditTransactionModal.tsx
  - Implement client component with modal dialog
  - Pre-populate fields with transaction data
  - Add amount input with validation (positive number)
  - Add category input
  - Add note textarea
  - Add submit button with loading state
  - Call PUT /api/transactions/update on submit
  - Close modal and trigger onSave callback on success
  - Display error messages on failure
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [-] 11.1 Write property test for edit modal pre-population

  - **Property 17: Edit modal pre-population**
  - **Validates: Requirements 6.2**

- [ ] 11.2 Write unit tests for EditTransactionModal component


  - Test modal opens with pre-populated fields
  - Test amount validation
  - Test submit button disabled during loading
  - Test error display on failure
  - _Requirements: 6.1, 6.2, 6.4, 6.5_

- [ ] 12. Create DeleteConfirmationModal component


- [ ] 12. Create DeleteConfirmationModal component



  - Create app/_components/DeleteConfirmationModal.tsx
  - Implement client component with modal dialog
  - Display "Are you sure you want to delete this transaction?" message
  - Add Confirm and Cancel buttons
  - Show loading state on Confirm button during deletion
  - Call DELETE /api/transactions/delete on confirm
  - Trigger onConfirm callback on success
  - Display error message on failure
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [ ] 12.1 Write property test for deletion UI removal
  - **Property 20: Deletion UI removal**
  - **Validates: Requirements 7.4**

- [ ] 12.2 Write unit tests for DeleteConfirmationModal component
  - Test modal displays correct message
  - Test confirm button triggers deletion
  - Test cancel button closes modal
  - Test loading state during deletion
  - Test error display on failure

  - _Requirements: 7.1, 7.2, 7.3, 7.5_


- [x] 13. Create AllTransactionsPage



  - Create app/transactions/page.tsx
  - Implement server/client hybrid page
  - Add FilterPanel component
  - Add sort controls (dropdown or buttons)
  - Add TransactionTable component
  - Add pagination controls (page numbers and next/prev buttons)
  - Manage filter, sort, and pagination state
  - Fetch transactions via GET /api/transactions with query params
  - Handle edit action (open EditTransactionModal)
  - Handle delete action (open DeleteConfirmationModal)
  - Refresh transaction list after edit/delete
  - Display loading indicator during fetch
  - Display empty state if no transactions
  - _Requirements: 2.1, 2.3, 2.5, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 14.1_

- [x] 13.1 Write property test for authentication requirement


  - **Property 5: Authentication requirement**
  - **Validates: Requirements 2.4**

- [x] 13.2 Write unit tests for AllTransactionsPage


  - Test page renders with all components
  - Test filter changes trigger data fetch
  - Test sort changes trigger data fetch
  - Test pagination controls work correctly
  - Test edit modal opens with correct transaction
  - Test delete modal opens
  - _Requirements: 2.1, 2.3, 4.1, 5.1_


- [x] 14. Add navigation to AllTransactionsPage


  - Update app/dashboard/page.tsx to add "View All Transactions" link
  - Update app/layout.tsx navigation to include Transactions link
  - _Requirements: 2.1_

- [x] 15. Create analytics page scaffolding





  - Create app/analytics/monthly/page.tsx with placeholder content
  - Create app/analytics/categories/page.tsx with placeholder content
  - Create app/analytics/mood-correlation/page.tsx with placeholder content
  - Add "Coming Soon" or "Under Construction" message to each page
  - Add navigation links in dashboard or layout
  - _Requirements: 10.1, 10.2, 10.3, 10.4_

- [x] 15.1 Write unit tests for analytics pages


  - Test /analytics/monthly route exists and renders
  - Test /analytics/categories route exists and renders
  - Test /analytics/mood-correlation route exists and renders
  - Test placeholder content is displayed
  - _Requirements: 10.1, 10.2, 10.3, 10.4_


- [-] 16. Implement responsive design for mobile


  - Update TransactionTable to use card layout on small screens
  - Update FilterPanel to stack controls vertically on mobile
  - Update EditTransactionModal to be full-screen on mobile
  - Test all components on various viewport sizes
  - _Requirements: 13.1, 13.2, 13.4, 13.5_

- [x] 16.1 Write unit tests for responsive design


  - Test TransactionTable switches to card layout on mobile
  - Test EditTransactionModal is full-screen on mobile
  - Test layout adjusts on viewport size change
  - _Requirements: 13.1, 13.2, 13.4, 13.5_
-

- [x] 17. Add loading states and user feedback



  - Add loading indicators to all async operations
  - Add success messages/toasts for edit and delete operations
  - Add error messages for failed operations
  - Disable buttons during loading to prevent double-submission
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_

- [ ] 17.1 Write unit tests for loading states
  - Test loading indicators appear during fetch
  - Test buttons disabled during submission
  - Test success messages appear after operations
  - Test error messages appear on failures
  - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_

- [x] 18. Checkpoint - Ensure all tests pass




  - Ensure all tests pass, ask the user if questions arise.
- [-] 19. Performance optimization




- [ ] 19. Performance optimization

  - Verify database indexes are created and used
  - Test query performance with large datasets (1000+ transactions)
  - Implement virtual scrolling if needed for large lists
  - Add request caching for repeated filter combinations
  - _Requirements: 11.3_

- [ ] 19.1 Write performance tests
  - Test GET /api/transactions responds within 500ms
  - Test pagination loads within 300ms
  - Test edit/delete operations complete within 200ms
  - _Requirements: 11.3_


- [ ] 20. Final checkpoint - Ensure all tests pass

  - Ensure all tests pass, ask the user if questions arise.
