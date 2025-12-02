# Technology Stack

## Frontend
- Next.js 15 with App Router
- React 18 with Server and Client Components
- TypeScript
- Tailwind CSS for styling

## Backend
- Next.js API Routes (serverless functions)
- Supabase PostgreSQL database
- Supabase Auth for authentication
- Row Level Security (RLS) for data protection

## AI/ML
- OpenAI GPT-4o-mini for emotion classification and insights
- AI services: mood classification, insight generation, conversational coach

## Deployment
- Vercel for frontend and API routes
- Supabase for backend services

## Testing
- Vitest for unit tests
- React Testing Library for component tests
- fast-check for property-based testing

## Key Dependencies
- @supabase/supabase-js
- openai
- tailwindcss

## Common Commands

### Development
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
```

### Testing
```bash
npm run test         # Run all tests
npm run test:unit    # Run unit tests
npm run test:watch   # Run tests in watch mode
```

### Database
- Database schema and migrations managed through Supabase dashboard or SQL scripts
- RLS policies must be enabled on all tables

## Environment Variables

Required environment variables:
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key (client-side)
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key (server-side only)
- `OPENAI_API_KEY` - OpenAI API key for AI services

All environment variables must be validated at application startup.
