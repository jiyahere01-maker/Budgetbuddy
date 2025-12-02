# Design Document

## Overview

The Transaction History Module extends BudgetBuddy with comprehensive transaction management capabilities. Built on the existing Next.js 15 App Router architecture, this module adds a Recent Transactions dashboard widget, a full-featured /transactions page with filtering/sorting/pagination, transaction editing and deletion functionality, and scaffolding for future analytics features. The design leverages the existing Supabase database schema with minimal modifications, adds new API routes for update and delete operations, and introduces reusable utility functions for formatting. The module maintains consistency with BudgetBuddy's emotion-aware approach by prominently displaying mood context alongside financial data.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Client Layer (Extended)                   │
│  Dashboard: RecentTransactions Widget (5 items)             │
│  /transactions: Full page with filters, sort, pagination    │
│  Modals: EditTransactionModal, DeleteConfirmation           │
└─────────────────┬───────────────────────────────────────────┘
                  │
┌─────────────────▼───────────────────────────────────────────┐
│                API Routes Layer (Extended)                   │
│  Existing: POST /api/transactions                           │
│  New: GET /api/transactions (with query params)             │
│       PUT /api/transactions/update                          │
│       DELETE /api/transactions/delete                       │
└─────────────────┬───────────────────────────────────────────┘
                  │
┌─────────────────▼───────────────────────────────────────────┐
│                    Supabase Database                         │
│  transactions table (extended with mood, deleted_at)        │
│  RLS policies (extended with UPDATE, DELETE)                │
└─────────────────────────────────────────────────────────────┘
```

### Integration with Existing BudgetBuddy

- **Reuses**: Existing authentication, Supabase client, Transaction type, error handling
- **Extends**: Dashboard page, transactions table schema, API routes
- **Adds**: New components, utility functions, analytics scaffolding

## Components and Interfaces

### Frontend Components

#### 1. RecentTransactions (Client Component)
- **Purpose**: Display last 5 transactions on dashboard
- **Location**: `app/_components/RecentTransactions.tsx`
- **Props**: None (fetches data internally)
- **State**: 
  - `transactions: Transaction[]`
  - `loading: boolean`
  - `error: string | null`
- **Behavior**:
  - Fetches last 5 transactions on mount via GET /api/transactions?limit=5
  - Displays in card/list format with amount, category, date, mood emoji, note
  - Shows loading skeleton during fetch
  - Displays empty state if no transactions
  - Refreshes when new transaction is added (via callback from TransactionForm)

#### 2. AllTransactionsPage (Server/Client Hybrid)
- **Purpose**: Full transaction management interface
- **Location**: `app/transactions/page.tsx`
- **Composition**: Contains TransactionTable, FilterPanel, SortControls, Pagination
- **Layout**: 
  - Top: Filter controls (date range, category, amount, search)
  - Middle: Sort controls (dropdown or buttons)
  - Main: Transaction table
  - Bottom: Pagination controls

#### 3. TransactionTable (Client Component)
- **Purpose**: Display transactions in tabular format with actions
- **Location**: `app/_components/TransactionTable.tsx`
- **Props**: 
  - `transactions: Transaction[]`
  - `onEdit: (transaction: Transaction) => void`
  - `onDelete: (id: string) => void`
- **Columns**: Date, Category, Amount, Mood Emoji, Note, Actions (Edit/Delete icons)
- **Responsive**: Converts to card layout on mobile

#### 4. FilterPanel (Client Component)
- **Purpose**: Provide filtering controls
- **Location**: `app/_components/FilterPanel.tsx`
- **Props**: 
  - `onFilterChange: (filters: TransactionFilters) => void`
- **State**:
  - `dateRange: { start: Date | null, end: Date | null }`
  - `category: string | null`
  - `amountRange: { min: number, max: number }`
  - `searchText: string`
- **Controls**:
  - Date range picker (start/end dates)
  - Category dropdown (populated from existing categories)
  - Amount range slider (min/max)
  - Search input (debounced)

#### 5. EditTransactionModal (Client Component)
- **Purpose**: Edit existing transaction
- **Location**: `app/_components/EditTransactionModal.tsx`
- **Props**:
  - `transaction: Transaction | null`
  - `isOpen: boolean`
  - `onClose: () => void`
  - `onSave: () => void`
- **State**:
  - `amount: string`
  - `category: string`
  - `note: string`
  - `loading: boolean`
- **Behavior**:
  - Pre-populates fields with transaction data
  - Validates amount is numeric and positive
  - Calls PUT /api/transactions/update on submit
  - Closes modal and triggers refresh on success

#### 6. DeleteConfirmationModal (Client Component)
- **Purpose**: Confirm transaction deletion
- **Location**: `app/_components/DeleteConfirmationModal.tsx`
- **Props**:
  - `isOpen: boolean`
  - `onConfirm: () => void`
  - `onCancel: () => void`
  - `loading: boolean`
- **Behavior**:
  - Displays "Are you sure?" message
  - Calls DELETE /api/transactions/delete on confirm
  - Shows loading state during deletion

#### 7. Analytics Scaffold Components
- **Purpose**: Placeholder pages for future analytics
- **Locations**:
  - `app/analytics/monthly/page.tsx`
  - `app/analytics/categories/page.tsx`
  - `app/analytics/mood-correlation/page.tsx`
- **Content**: Simple placeholder text indicating future implementation

### API Routes

#### GET /api/transactions
- **Purpose**: Fetch transactions with filtering, sorting, pagination
- **Query Parameters**:
  - `limit?: number` (default: 50, max: 100)
  - `offset?: number` (default: 0)
  - `startDate?: string` (ISO date)
  - `endDate?: string` (ISO date)
  - `category?: string`
  - `minAmount?: number`
  - `maxAmount?: number`
  - `search?: string` (searches note field)
  - `sortBy?: 'date' | 'amount' | 'category'` (default: 'date')
  - `sortOrder?: 'asc' | 'desc'` (default: 'desc')
- **Process**:
  1. Validate authentication
  2. Parse and validate query parameters
  3. Build Supabase query with filters
  4. Apply sorting
  5. Apply pagination (limit/offset)
  6. Exclude soft-deleted transactions (deleted_at IS NULL)
  7. Return transactions array and total count
- **Output**: `{ data: { transactions: Transaction[], total: number } }` or `{ error }`
- **Auth**: Requires valid Supabase session token

#### PUT /api/transactions/update
- **Purpose**: Update existing transaction
- **Input**: `{ id: string, amount?: number, category?: string, note?: string }`
- **Process**:
  1. Validate authentication
  2. Validate transaction ID is UUID
  3. Validate at least one field to update
  4. Validate amount if provided (positive number)
  5. Verify transaction belongs to authenticated user
  6. Update transaction in database
  7. Return updated transaction
- **Output**: `{ data: Transaction }` or `{ error }`
- **Auth**: Requires valid Supabase session token
- **RLS**: User can only update their own transactions

#### DELETE /api/transactions/delete
- **Purpose**: Delete transaction (soft or hard delete)
- **Input**: `{ id: string, hard?: boolean }`
- **Process**:
  1. Validate authentication
  2. Validate transaction ID is UUID
  3. Verify transaction belongs to authenticated user
  4. If hard delete: permanently remove from database
  5. If soft delete: set deleted_at to current timestamp
  6. Return success confirmation
- **Output**: `{ data: { success: true } }` or `{ error }`
- **Auth**: Requires valid Supabase session token
- **RLS**: User can only delete their own transactions
- **Default**: Soft delete (recommended for data integrity)

### Utility Functions

#### formatAmount(amount: number, locale?: string): string
- **Purpose**: Format currency amounts consistently
- **Location**: `lib/formatters.ts`
- **Implementation**:
  ```typescript
  export function formatAmount(amount: number, locale: string = 'en-US'): string {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)
  }
  ```
- **Handles**: Negative amounts, large numbers, locale variations
- **Default**: Returns "$0.00" for invalid input

#### formatDate(date: string | Date, format?: 'short' | 'long'): string
- **Purpose**: Format dates consistently
- **Location**: `lib/formatters.ts`
- **Implementation**:
  ```typescript
  export function formatDate(date: string | Date, format: 'short' | 'long' = 'short'): string {
    const d = typeof date === 'string' ? new Date(date) : date
    if (isNaN(d.getTime())) return 'Invalid date'
    
    if (format === 'long') {
      return d.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })
    }
    return d.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: '2-digit', 
      day: '2-digit' 
    })
  }
  ```
- **Handles**: ISO strings, Date objects, invalid dates
- **Default**: Returns "Invalid date" for unparseable input

#### emotionToEmoji(mood: string | null | undefined): string
- **Purpose**: Convert mood labels to emoji representations
- **Location**: `lib/formatters.ts`
- **Implementation**:
  ```typescript
  export function emotionToEmoji(mood: string | null | undefined): string {
    if (!mood) return '😐' // neutral default
    
    const emojiMap: Record<string, string> = {
      happy: '😊',
      sad: '😢',
      stress: '😰',
      anxious: '😟',
      excited: '🤩',
      bored: '😑',
      motivated: '💪',
      impulsive: '🤔',
      neutral: '😐',
      loneliness: '😔',
    }
    
    return emojiMap[mood.toLowerCase()] || '😐'
  }
  ```
- **Handles**: Null/undefined, unknown moods, case variations
- **Default**: Returns neutral emoji for unknown moods

## Data Models

### Database Schema Extensions

#### transactions table (modifications)
```sql
-- Add mood field to store mood label
ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS mood TEXT;

-- Add deleted_at for soft delete support
ALTER TABLE transactions 
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- Create index for soft delete queries
CREATE INDEX IF NOT EXISTS idx_transactions_deleted 
  ON transactions(user_id, deleted_at) 
  WHERE deleted_at IS NULL;

-- Create indexes for filtering and sorting
CREATE INDEX IF NOT EXISTS idx_transactions_category 
  ON transactions(user_id, category);

CREATE INDEX IF NOT EXISTS idx_transactions_amount 
  ON transactions(user_id, amount);

CREATE INDEX IF NOT EXISTS idx_transactions_created_date 
  ON transactions(user_id, DATE(created_at));
```

#### Row Level Security Policies (additions)
```sql
-- Add UPDATE policy for transactions
CREATE POLICY "Users can update own transactions"
  ON transactions FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Add DELETE policy for transactions
CREATE POLICY "Users can delete own transactions"
  ON transactions FOR DELETE
  USING (auth.uid() = user_id);
```

### TypeScript Interfaces (extensions)

```typescript
// Extended Transaction type
export type Transaction = {
  id?: string;
  user_id?: string;
  amount: number;
  category?: string;
  note?: string;
  is_impulse?: boolean;
  emotion_trigger?: string;
  mood?: string; // NEW: mood label
  deleted_at?: string | null; // NEW: soft delete timestamp
  created_at?: string;
}

// Filter parameters
export type TransactionFilters = {
  startDate?: Date | null;
  endDate?: Date | null;
  category?: string | null;
  minAmount?: number;
  maxAmount?: number;
  searchText?: string;
}

// Sort parameters
export type TransactionSort = {
  sortBy: 'date' | 'amount' | 'category';
  sortOrder: 'asc' | 'desc';
}

// Pagination parameters
export type PaginationParams = {
  limit: number;
  offset: number;
}

// API response for transaction list
export type TransactionListResponse = {
  data?: {
    transactions: Transaction[];
    total: number;
  };
  error?: string;
}

// Update request
export type TransactionUpdateRequest = {
  id: string;
  amount?: number;
  category?: string;
  note?: string;
}

// Delete request
export type TransactionDeleteRequest = {
  id: string;
  hard?: boolean;
}
```



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Recent transactions limit

*For any* authenticated user, fetching recent transactions should return at most 5 transactions, ordered by date descending.

**Validates: Requirements 1.2, 1.5**

### Property 2: Transaction display completeness

*For any* transaction displayed in the UI, the rendered output should contain amount, category, date, mood emoji, and note fields (or placeholder for missing note).

**Validates: Requirements 1.3**

### Property 3: User data isolation

*For any* authenticated user, fetching transactions should return only transactions belonging to that user, never transactions from other users.

**Validates: Requirements 2.2**

### Property 4: Table structure completeness

*For any* transaction table rendering, all required columns (date, category, amount, mood emoji, note, edit icon, delete icon) should be present.

**Validates: Requirements 2.3**

### Property 5: Authentication requirement

*For any* unauthenticated request to transaction endpoints, the system should reject the request and redirect to login.

**Validates: Requirements 2.4**

### Property 6: Date range filtering

*For any* date range filter applied, all returned transactions should have created_at timestamps within the specified range (inclusive).

**Validates: Requirements 3.1**

### Property 7: Category filtering

*For any* category filter applied, all returned transactions should have a category field matching the filter value.

**Validates: Requirements 3.2**

### Property 8: Amount range filtering

*For any* amount range filter applied, all returned transactions should have amounts within the specified min and max values (inclusive).

**Validates: Requirements 3.3**

### Property 9: Search text filtering

*For any* search text applied, all returned transactions should have notes containing the search text (case-insensitive).

**Validates: Requirements 3.4**

### Property 10: Multiple filter composition

*For any* combination of filters applied simultaneously, all returned transactions should satisfy every filter criterion (AND logic).

**Validates: Requirements 3.5**

### Property 11: Date sort descending

*For any* transaction list sorted by date descending, each transaction should have a created_at timestamp less than or equal to the previous transaction.

**Validates: Requirements 4.1**

### Property 12: Date sort ascending

*For any* transaction list sorted by date ascending, each transaction should have a created_at timestamp greater than or equal to the previous transaction.

**Validates: Requirements 4.2**

### Property 13: Amount sort descending

*For any* transaction list sorted by amount descending, each transaction should have an amount less than or equal to the previous transaction.

**Validates: Requirements 4.3**

### Property 14: Amount sort ascending

*For any* transaction list sorted by amount ascending, each transaction should have an amount greater than or equal to the previous transaction.

**Validates: Requirements 4.4**

### Property 15: Category sort alphabetical

*For any* transaction list sorted by category, each transaction should have a category that is alphabetically greater than or equal to the previous transaction's category.

**Validates: Requirements 4.5**

### Property 16: Pagination enforcement

*For any* transaction query with more than 50 results, the system should return results in pages with a maximum of 50 transactions per page.

**Validates: Requirements 5.1**

### Property 17: Edit modal pre-population

*For any* transaction being edited, the edit modal should pre-populate all fields with the current transaction values.

**Validates: Requirements 6.2**

### Property 18: Transaction update persistence

*For any* transaction update submitted, after the update completes, querying the database should return the transaction with the updated values.

**Validates: Requirements 6.4**

### Property 19: Transaction deletion

*For any* transaction deletion confirmed, after the deletion completes, querying the database should not return the deleted transaction.

**Validates: Requirements 7.3**

### Property 20: Deletion UI removal

*For any* transaction successfully deleted, the transaction should no longer appear in the displayed transaction list.

**Validates: Requirements 7.4**

### Property 21: Mood to emoji mapping

*For any* transaction with a mood label, the displayed emoji should match the mood according to the emotionToEmoji mapping function.

**Validates: Requirements 8.1**

### Property 22: Emoji mapping consistency

*For any* mood label, the emotionToEmoji function should always return the same emoji regardless of where it's called in the application.

**Validates: Requirements 8.3**

### Property 23: Amount formatting

*For any* transaction amount, the formatted display should include a currency symbol and exactly two decimal places.

**Validates: Requirements 9.1**

### Property 24: Date formatting

*For any* transaction date, the formatted display should be in a consistent human-readable format (MM/DD/YYYY or similar).

**Validates: Requirements 9.2**

### Property 25: Locale-aware formatting

*For any* amount formatted with a specific locale, the output should use that locale's number formatting conventions.

**Validates: Requirements 9.3**

### Property 26: Date formatting consistency

*For any* date value, formatting it multiple times should produce the same formatted string.

**Validates: Requirements 9.4**

### Property 27: Mood field persistence

*For any* transaction created or updated with a mood value, querying the database should return the transaction with the mood field populated.

**Validates: Requirements 11.1**

### Property 28: Note field persistence

*For any* transaction created or updated with a note value, querying the database should return the transaction with the note field populated.

**Validates: Requirements 11.2**

### Property 29: Soft delete marking

*For any* transaction soft deleted, the database record should have a deleted_at timestamp set to the deletion time.

**Validates: Requirements 11.4**

### Property 30: Soft delete exclusion

*For any* transaction query, soft-deleted transactions (those with deleted_at not null) should not appear in the results by default.

**Validates: Requirements 11.5**

### Property 31: Utility function safety

*For any* invalid input to utility functions (formatAmount, formatDate, emotionToEmoji), the function should return a safe default value without throwing errors.

**Validates: Requirements 12.4**

## Error Handling

### Error Categories

1. **Authentication Errors**
   - Missing auth token → Return 401 with message "Authentication required"
   - Invalid auth token → Return 401 with message "Invalid authentication token"
   - Expired session → Return 401 with message "Session expired, please log in again"

2. **Validation Errors**
   - Invalid transaction ID → Return 400 with message "Invalid transaction ID format"
   - Invalid amount → Return 400 with message "Amount must be a positive number"
   - Missing required fields → Return 400 with message "Required field missing: {field_name}"
   - Invalid date range → Return 400 with message "Start date must be before end date"
   - Invalid query parameters → Return 400 with message "Invalid query parameter: {param_name}"

3. **Authorization Errors**
   - User attempting to edit another user's transaction → Return 403 with message "You do not have permission to modify this transaction"
   - User attempting to delete another user's transaction → Return 403 with message "You do not have permission to delete this transaction"

4. **Database Errors**
   - Transaction not found → Return 404 with message "Transaction not found"
   - Connection failure → Return 503 with message "Service temporarily unavailable"
   - Query timeout → Return 504 with message "Request timed out, please try again"
   - Constraint violation → Return 409 with message "Data conflict, please refresh and try again"

5. **Client-Side Errors**
   - Network failure during fetch → Display "Unable to load transactions. Please check your connection."
   - Network failure during update → Display "Failed to update transaction. Please try again."
   - Network failure during delete → Display "Failed to delete transaction. Please try again."
   - Invalid form input → Display inline validation errors on form fields

### Error Handling Strategy

- **API Routes**: Use try-catch blocks, validate all inputs, return appropriate HTTP status codes
- **Client Components**: Use error boundaries, display user-friendly messages, provide retry options
- **Utility Functions**: Return safe defaults for invalid inputs, never throw exceptions
- **Database Operations**: Log detailed errors server-side, return generic messages to client
- **Loading States**: Always show loading indicators during async operations
- **Optimistic Updates**: Update UI immediately, rollback on failure with error message

## Testing Strategy

### Unit Testing

Unit tests will verify specific examples, edge cases, and component behavior:

**Component Tests**:
- RecentTransactions renders correctly with 0, 1, 3, and 5 transactions
- TransactionTable displays all columns correctly
- FilterPanel controls update state correctly
- EditTransactionModal pre-populates fields with transaction data
- DeleteConfirmationModal displays correct message

**API Route Tests**:
- GET /api/transactions returns 401 for unauthenticated requests
- GET /api/transactions applies filters correctly
- PUT /api/transactions/update validates input fields
- DELETE /api/transactions/delete requires transaction ID
- All routes handle database errors gracefully

**Utility Function Tests**:
- formatAmount handles positive, negative, zero, and large numbers
- formatDate handles ISO strings, Date objects, and invalid dates
- emotionToEmoji handles known moods, unknown moods, null, and undefined

**Edge Cases**:
- Transactions with missing notes display placeholder
- Transactions with no mood display neutral emoji
- Empty transaction list displays empty state
- Negative amounts display with visual indication
- Soft-deleted transactions are excluded from queries

**Testing Framework**: Vitest for unit tests, React Testing Library for component tests

### Property-Based Testing

Property-based tests will verify universal properties hold across all inputs:

**Testing Framework**: fast-check (JavaScript property-based testing library)

**Configuration**: Each property test will run a minimum of 100 iterations with randomly generated inputs

**Property Test Requirements**:
- Each property-based test MUST include a comment tag: `// Feature: transaction-history-module, Property {number}: {property_text}`
- Each property-based test MUST reference the correctness property from this design document
- Each correctness property MUST be implemented by a SINGLE property-based test

**Key Property-Based Tests**:

- **Property 1**: Generate random user IDs, verify recent transactions returns ≤ 5 items
- **Property 3**: Generate multiple users with transactions, verify data isolation
- **Property 6**: Generate random date ranges and transactions, verify all results within range
- **Property 7**: Generate random categories and transactions, verify filtering correctness
- **Property 8**: Generate random amount ranges and transactions, verify filtering correctness
- **Property 10**: Generate random filter combinations, verify AND logic
- **Property 11-15**: Generate random transaction lists, verify sort order correctness
- **Property 18**: Generate random transaction updates, verify persistence (round-trip)
- **Property 19**: Generate random transactions, delete them, verify removal
- **Property 21**: Generate random moods, verify emoji mapping correctness
- **Property 22**: Generate random moods, verify consistency across multiple calls
- **Property 23**: Generate random amounts, verify formatting includes $ and 2 decimals
- **Property 26**: Generate random dates, verify formatting consistency
- **Property 29**: Generate random transactions, soft delete them, verify deleted_at set
- **Property 30**: Generate transactions with some deleted, verify exclusion from queries
- **Property 31**: Generate invalid inputs to utility functions, verify safe defaults

**Generator Strategy**:
- Create smart generators for transactions with realistic amounts ($0.01 to $10,000)
- Generate valid categories from predefined list (groceries, dining, entertainment, etc.)
- Generate dates within reasonable ranges (past 2 years)
- Generate mood labels from known set (happy, sad, stress, etc.)
- Include edge cases: empty strings, null values, boundary values

### Integration Testing

Integration tests will verify end-to-end flows:

- **Full transaction lifecycle**: Create → View → Edit → Delete
- **Filter and sort flow**: Apply filters → Apply sort → Verify results
- **Pagination flow**: Load page 1 → Load page 2 → Verify no duplicates
- **Authentication flow**: Unauthenticated request → Redirect → Login → Retry
- **Error recovery**: Network failure → Retry → Success

### Performance Testing

- Verify GET /api/transactions responds within 500ms for queries with filters
- Verify pagination loads additional pages within 300ms
- Verify edit/delete operations complete within 200ms
- Test with large datasets (1000+ transactions) to ensure indexes are effective

## Security Considerations

### Authentication and Authorization

- All API routes require valid Supabase authentication token
- Row Level Security policies enforce user data isolation
- Users can only view, edit, and delete their own transactions
- Transaction IDs are UUIDs to prevent enumeration attacks

### Input Validation

- Validate all query parameters (dates, amounts, categories)
- Sanitize search text to prevent SQL injection
- Validate transaction IDs are valid UUIDs
- Limit query result sizes to prevent resource exhaustion

### Data Privacy

- Soft delete preserves data for audit purposes while hiding from users
- Hard delete option available for GDPR compliance
- No transaction data exposed in URLs (use POST for sensitive operations)
- Error messages don't leak sensitive information

## Performance Optimizations

### Database Optimizations

- Indexes on (user_id, created_at DESC) for fast recent transaction queries
- Indexes on (user_id, category) for category filtering
- Indexes on (user_id, amount) for amount range filtering
- Partial index on (user_id, deleted_at) WHERE deleted_at IS NULL for soft delete queries

### Frontend Optimizations

- Debounce search input (300ms) to reduce API calls
- Implement virtual scrolling for large transaction lists
- Cache filter options (categories) to avoid repeated queries
- Use React.memo for TransactionTable rows to prevent unnecessary re-renders
- Lazy load EditTransactionModal and DeleteConfirmationModal

### API Optimizations

- Return total count with paginated results to avoid separate count query
- Use Supabase's built-in pagination (limit/offset) for efficiency
- Implement request caching for repeated filter combinations
- Use connection pooling for database connections

## Deployment Considerations

### Database Migrations

- Create migration script for adding mood and deleted_at columns
- Create migration script for new indexes
- Create migration script for UPDATE and DELETE RLS policies
- Test migrations on staging environment before production

### Environment Variables

- No new environment variables required (reuses existing Supabase config)

### Rollout Strategy

- Deploy database migrations first
- Deploy API routes (backward compatible with existing code)
- Deploy frontend components
- Monitor error rates and performance metrics
- Gradual rollout to users (feature flag if available)

### Monitoring

- Track API response times for new endpoints
- Monitor database query performance
- Track error rates for edit/delete operations
- Monitor user engagement with transaction history features
