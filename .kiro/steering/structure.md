# Project Structure

## Directory Organization

```
/
├── app/                          # Next.js App Router
│   ├── page.tsx                  # Landing page
│   ├── dashboard/                # Dashboard route
│   │   └── page.tsx              # Main dashboard view
│   ├── _components/              # Shared React components
│   │   ├── MoodCard.tsx          # Mood input component (client)
│   │   ├── TransactionForm.tsx   # Transaction form (client)
│   │   ├── InsightsPanel.tsx     # Insights display (client)
│   │   └── CoachChat.tsx         # AI coach interface (client)
│   └── api/                      # API routes
│       ├── mood/
│       │   └── route.ts          # POST /api/mood
│       ├── transactions/
│       │   └── route.ts          # POST /api/transactions
│       ├── insights/
│       │   └── route.ts          # GET /api/insights
│       └── ai/
│           └── coach/
│               └── route.ts      # POST /api/ai/coach
├── lib/                          # Utility libraries
│   ├── supabaseClient.ts         # Supabase client configuration
│   └── ai.ts                     # AI service functions
├── types/                        # TypeScript type definitions
│   └── index.ts                  # Shared types (MoodEntry, Transaction, Insight)
├── .kiro/                        # Kiro configuration
│   ├── specs/                    # Feature specifications
│   └── steering/                 # AI assistant guidance
└── public/                       # Static assets
```

## Component Architecture

### Server vs Client Components
- Use React Server Components by default for better performance
- Mark components as 'use client' only when needed for:
  - Form submissions and user interactions
  - State management (useState, useReducer)
  - Browser APIs

### API Route Pattern
All API routes follow this structure:
1. Validate authentication using Supabase session
2. Extract and validate request data
3. Call appropriate service functions (AI or database)
4. Return JSON response with data or error

## Database Schema

Tables in Supabase PostgreSQL:
- `mood_entries` - User mood logs with AI classification
- `transactions` - Financial transactions with emotional context
- `insights` - AI-generated spending insights
- `goals` - (Future) User financial goals

All tables:
- Use UUID primary keys
- Reference `auth.users(id)` for user_id with CASCADE delete
- Have `created_at` timestamp with default NOW()
- Include indexes on `(user_id, created_at DESC)` for performance
- Enforce Row Level Security policies

## Naming Conventions

- Files: camelCase for utilities, PascalCase for components
- Components: PascalCase (e.g., MoodCard.tsx)
- API routes: lowercase with route.ts (e.g., mood/route.ts)
- Types: PascalCase for interfaces (e.g., MoodEntry)
- Functions: camelCase (e.g., classifyMood)
- Database tables: snake_case (e.g., mood_entries)

## Code Organization Principles

- Separate concerns: UI components, API logic, AI services, database operations
- Keep components focused and single-purpose
- Extract reusable logic into lib/ utilities
- Use TypeScript interfaces for all data structures
- Implement proper error handling at every layer
- Add loading states for all async operations
