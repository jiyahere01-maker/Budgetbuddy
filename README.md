# BudgetBuddy

An emotion-aware AI-powered personal finance application that helps users manage their money by understanding emotional triggers that influence spending behavior.

## Features

- Mood tracking with AI-powered emotion classification
- Transaction logging with emotional context analysis
- Impulse spending detection and prevention
- AI-generated insights correlating emotions with spending patterns
- Conversational AI coach for personalized financial guidance
- Adaptive budget recommendations based on emotional states

## Tech Stack

- **Frontend**: Next.js 15 with App Router, React 18, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes (serverless functions)
- **Database**: Supabase PostgreSQL with Row Level Security
- **Authentication**: Supabase Auth
- **AI/ML**: OpenAI GPT-4o-mini
- **Testing**: Vitest, React Testing Library, fast-check

## Getting Started

### Prerequisites

- Node.js 20.x or higher
- npm or yarn
- Supabase account
- OpenAI API key

### Installation

1. Clone the repository
2. Install dependencies:

```bash
npm install
```

3. Set up environment variables:

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
OPENAI_API_KEY=your_openai_api_key
```

### Development

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Testing

Run all tests:

```bash
npm run test
```

Run unit tests:

```bash
npm run test:unit
```

Run tests in watch mode:

```bash
npm run test:watch
```

### Building for Production

```bash
npm run build
npm run start
```

## Project Structure

```
/
├── app/                    # Next.js App Router
│   ├── page.tsx           # Landing page
│   ├── layout.tsx         # Root layout
│   ├── globals.css        # Global styles
│   ├── dashboard/         # Dashboard route
│   ├── _components/       # Shared React components
│   └── api/              # API routes
├── lib/                   # Utility libraries
│   ├── env.ts            # Environment validation
│   └── supabaseClient.ts # Supabase client (to be added)
├── types/                 # TypeScript type definitions
└── .kiro/                # Kiro configuration
    └── specs/            # Feature specifications
```

## Environment Variables

All required environment variables are validated at application startup. Missing or invalid variables will cause the application to fail with a clear error message.

Required variables:
- `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key (client-side)
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key (server-side only)
- `OPENAI_API_KEY` - OpenAI API key for AI services

## License

MIT
