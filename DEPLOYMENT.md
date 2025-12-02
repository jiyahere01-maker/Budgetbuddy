# BudgetBuddy Deployment Guide

This guide provides comprehensive instructions for deploying BudgetBuddy to production using Vercel and Supabase.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Variables Setup](#environment-variables-setup)
3. [Supabase Setup](#supabase-setup)
4. [Vercel Deployment](#vercel-deployment)
5. [Testing Procedures](#testing-procedures)
6. [Post-Deployment Verification](#post-deployment-verification)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

Before deploying BudgetBuddy, ensure you have:

- **Node.js 20.x or higher** installed locally
- **Git** repository with your BudgetBuddy code
- **Supabase account** (free tier available at https://supabase.com)
- **OpenAI API account** with API key (https://platform.openai.com)
- **Vercel account** (free tier available at https://vercel.com)
- **GitHub/GitLab/Bitbucket** account for repository hosting

---

## Environment Variables Setup

BudgetBuddy requires four environment variables to function correctly. All variables are validated at application startup.

### Required Environment Variables

| Variable | Description | Where to Get It | Required For |
|----------|-------------|-----------------|--------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL | Supabase Dashboard → Settings → API | Client & Server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous/public key | Supabase Dashboard → Settings → API | Client & Server |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (secret) | Supabase Dashboard → Settings → API | Server Only |
| `OPENAI_API_KEY` | OpenAI API key for AI services | OpenAI Platform → API Keys | Server Only |

### Environment Variable Format

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# OpenAI Configuration
OPENAI_API_KEY=sk-proj-...
```

### Security Notes

⚠️ **IMPORTANT SECURITY CONSIDERATIONS:**

1. **Never commit** `.env.local` or any file containing actual credentials to version control
2. **SUPABASE_SERVICE_ROLE_KEY** and **OPENAI_API_KEY** must NEVER be exposed to the client
3. Variables prefixed with `NEXT_PUBLIC_` are exposed to the browser - only use for public keys
4. Use Vercel's environment variable encryption for production secrets
5. Rotate keys immediately if they are accidentally exposed

### Local Development Setup

1. Copy the example environment file:
```bash
cp .env.example .env.local
```

2. Fill in your credentials in `.env.local`

3. Verify environment variables are valid:
```bash
npm run test:unit -- lib/env.test.ts
```

---

## Supabase Setup

### Step 1: Create Supabase Project

1. Go to https://supabase.com and sign in
2. Click "New Project"
3. Fill in project details:
   - **Name**: budgetbuddy-production (or your preferred name)
   - **Database Password**: Generate a strong password (save it securely)
   - **Region**: Choose closest to your users
4. Wait for project to be provisioned (2-3 minutes)

### Step 2: Apply Database Schema

1. Navigate to your Supabase project dashboard
2. Go to **SQL Editor** (left sidebar)
3. Click **New Query**
4. Copy the entire contents of `supabase/migrations/001_initial_schema.sql`
5. Paste into the SQL Editor
6. Click **Run** (or press Ctrl/Cmd + Enter)
7. Verify success message appears

### Step 3: Verify Database Setup

Run the verification queries to ensure everything is set up correctly:

1. In the SQL Editor, create a new query
2. Copy contents from `supabase/verify-schema.sql`
3. Run the query
4. Expected results:
   - 3 tables: `mood_entries`, `transactions`, `insights`
   - All tables have RLS enabled
   - 6 policies total (2 per table: SELECT and INSERT)
   - 3 indexes created

### Step 4: Configure Authentication

1. Go to **Authentication** → **Providers** in Supabase dashboard
2. Enable **Email** provider (enabled by default)
3. Optional: Enable additional providers (Google, GitHub, etc.)
4. Configure email templates:
   - Go to **Authentication** → **Email Templates**
   - Customize confirmation and password reset emails
5. Set up redirect URLs:
   - Go to **Authentication** → **URL Configuration**
   - Add your production domain: `https://your-app.vercel.app`
   - Add local development: `http://localhost:3000`

### Step 5: Get API Credentials

1. Go to **Settings** → **API**
2. Copy the following values:
   - **Project URL** → Use for `NEXT_PUBLIC_SUPABASE_URL`
   - **anon/public key** → Use for `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key** → Use for `SUPABASE_SERVICE_ROLE_KEY` (click "Reveal" to see)

⚠️ **Keep the service_role key secret!** It bypasses Row Level Security.

### Database Schema Details

The schema includes:

**Tables:**
- `mood_entries` - User mood logs with AI classification (mood_label, mood_score 0-10, note, timestamp)
- `transactions` - Financial transactions (amount, category, note, is_impulse flag, emotion_trigger)
- `insights` - AI-generated insights (stored as JSONB with title, summary, nudge, changes)

**Security:**
- Row Level Security (RLS) enabled on all tables
- Users can only access their own data
- Policies enforce user_id matching auth.uid()

**Performance:**
- Indexes on (user_id, created_at DESC) for efficient queries
- Optimized for recent data retrieval patterns

---

## Vercel Deployment

### Step 1: Prepare Repository

1. Ensure your code is pushed to GitHub/GitLab/Bitbucket
2. Verify `.gitignore` excludes:
   - `.env.local`
   - `.env*.local`
   - `node_modules/`
3. Ensure `package.json` has correct scripts:
```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "test": "vitest",
    "test:unit": "vitest run",
    "test:watch": "vitest watch"
  }
}
```

### Step 2: Import Project to Vercel

1. Go to https://vercel.com and sign in
2. Click **Add New** → **Project**
3. Import your Git repository
4. Configure project:
   - **Framework Preset**: Next.js (auto-detected)
   - **Root Directory**: `./` (leave as default)
   - **Build Command**: `npm run build` (default)
   - **Output Directory**: `.next` (default)
   - **Install Command**: `npm install` (default)

### Step 3: Configure Environment Variables

In the Vercel project configuration:

1. Scroll to **Environment Variables** section
2. Add each variable:

```
NEXT_PUBLIC_SUPABASE_URL = https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY = eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY = eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
OPENAI_API_KEY = sk-proj-...
```

3. For each variable, select environments:
   - ✅ **Production**
   - ✅ **Preview** (optional, for testing)
   - ✅ **Development** (optional, for `vercel dev`)

4. Click **Add** for each variable

### Step 4: Deploy

1. Click **Deploy**
2. Wait for build to complete (2-5 minutes)
3. Vercel will:
   - Install dependencies
   - Run `npm run build`
   - Validate environment variables
   - Deploy to production

### Step 5: Configure Custom Domain (Optional)

1. Go to **Settings** → **Domains**
2. Add your custom domain
3. Follow DNS configuration instructions
4. Update Supabase redirect URLs to include custom domain

### Deployment Settings

**Recommended Vercel Settings:**

- **Node.js Version**: 20.x (set in project settings)
- **Build & Development Settings**:
  - Build Command: `npm run build`
  - Output Directory: `.next`
  - Install Command: `npm install`
- **Environment Variables**: All 4 required variables set
- **Serverless Function Region**: Same as Supabase region for lower latency

---

## Testing Procedures

### Pre-Deployment Testing (Local)

Before deploying, run the complete test suite locally:

```bash
# Install dependencies
npm install

# Run all tests (watch mode)
npm run test

# Run all tests once (CI mode)
npm run test:unit

# Run specific test suites
npm run test:unit lib/env.test.ts
npm run test:unit lib/supabaseClient.test.ts
npm run test:unit lib/ai.test.ts
npm run test:unit app/api/
```

**Expected Results:**
- All unit tests pass
- All property-based tests pass
- No TypeScript compilation errors
- Environment validation succeeds

### Build Testing

Test the production build locally:

```bash
# Create production build
npm run build

# Start production server
npm run start

# Open http://localhost:3000
```

**Verify:**
- ✅ Application starts without errors
- ✅ Landing page loads
- ✅ Authentication flow works
- ✅ Dashboard is accessible after login
- ✅ No console errors in browser

### Post-Deployment Testing (Production)

After deploying to Vercel, test the live application:

#### 1. Environment Validation
- Visit your production URL
- Check browser console for errors
- Verify no environment variable warnings

#### 2. Authentication Flow
```
Test Case: User Registration
1. Navigate to /auth
2. Sign up with new email
3. Check email for confirmation
4. Confirm email
5. Log in with credentials
✅ Expected: Successful login, redirect to dashboard
```

```
Test Case: Protected Routes
1. Log out
2. Try to access /dashboard directly
3. ✅ Expected: Redirect to /auth
```

#### 3. Mood Logging
```
Test Case: Mood Entry Creation
1. Log in to dashboard
2. Enter mood text: "Feeling stressed about bills"
3. Submit mood entry
4. ✅ Expected: 
   - Entry saved successfully
   - Mood classified (e.g., "stress", score 7-8)
   - Entry appears in history
```

#### 4. Transaction Logging
```
Test Case: Transaction Creation
1. Log in to dashboard
2. Enter transaction:
   - Amount: 50.00
   - Category: Shopping
   - Note: "Bought new shoes to feel better"
3. Submit transaction
4. ✅ Expected:
   - Transaction saved
   - Impulse flag detected (if applicable)
   - Transaction appears in history
```

#### 5. Insights Generation
```
Test Case: AI Insights
1. Log in to dashboard
2. Create 2-3 mood entries
3. Create 2-3 transactions
4. Click "Generate Insights"
5. ✅ Expected:
   - Insight generated within 3 seconds
   - Contains title, summary, nudge
   - Budget recommendations present
   - All percentage changes ≤ 20%
```

#### 6. AI Services
```
Test Case: OpenAI Integration
1. Submit mood entry
2. Check that mood classification completes
3. ✅ Expected:
   - Valid mood label returned
   - Score between 0-10
   - Processing time < 3 seconds
```

#### 7. Database Operations
```
Test Case: Data Persistence
1. Create mood entry
2. Create transaction
3. Refresh page
4. ✅ Expected: Data persists across page loads
```

#### 8. Error Handling
```
Test Case: Invalid Input
1. Try to submit empty mood text
2. Try to submit transaction with negative amount
3. ✅ Expected: Validation errors displayed
```

```
Test Case: Network Errors
1. Disable network (browser dev tools)
2. Try to submit form
3. ✅ Expected: Error message displayed
```

### Performance Testing

Monitor performance metrics:

```bash
# Use Lighthouse in Chrome DevTools
1. Open production site
2. Open DevTools (F12)
3. Go to Lighthouse tab
4. Run audit

✅ Target Scores:
- Performance: > 90
- Accessibility: > 90
- Best Practices: > 90
- SEO: > 90
```

**API Response Times:**
- Non-AI operations: < 1 second
- AI classification: < 3 seconds
- Page load: < 2 seconds

### Automated Testing in CI/CD

Add to your GitHub Actions workflow:

```yaml
name: Test and Deploy

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '20'
      - run: npm ci
      - run: npm run test
      - run: npm run build
```

---

## Post-Deployment Verification

### Checklist

After deployment, verify the following:

- [ ] **Environment Variables**
  - All 4 variables set in Vercel
  - No errors in Vercel deployment logs
  - Application starts successfully

- [ ] **Database**
  - All 3 tables exist in Supabase
  - RLS policies active
  - Indexes created
  - Can query tables from Supabase dashboard

- [ ] **Authentication**
  - Can sign up new users
  - Can log in existing users
  - Can log out
  - Protected routes redirect correctly
  - Email confirmations work

- [ ] **Core Features**
  - Mood logging works
  - Transaction logging works
  - Insights generation works
  - AI classification returns valid results

- [ ] **Performance**
  - API responses < 1s (non-AI)
  - AI processing < 3s
  - Page loads < 2s
  - No console errors

- [ ] **Security**
  - Service role key not exposed to client
  - RLS policies enforced
  - Users can only see own data
  - HTTPS enabled (automatic with Vercel)

### Monitoring

**Vercel Analytics:**
1. Go to your project in Vercel
2. Navigate to **Analytics** tab
3. Monitor:
   - Page views
   - Response times
   - Error rates

**Supabase Monitoring:**
1. Go to Supabase dashboard
2. Navigate to **Database** → **Logs**
3. Monitor:
   - Query performance
   - Error logs
   - Connection pool usage

**OpenAI Usage:**
1. Go to OpenAI Platform
2. Navigate to **Usage**
3. Monitor:
   - API calls
   - Token usage
   - Costs

---

## Troubleshooting

### Common Issues

#### Issue: "Environment variable validation failed"

**Symptoms:** Application fails to start, error message about missing variables

**Solution:**
1. Check Vercel environment variables are set correctly
2. Verify variable names match exactly (case-sensitive)
3. Ensure no extra spaces in variable values
4. Redeploy after fixing variables

#### Issue: "Failed to connect to Supabase"

**Symptoms:** Database operations fail, authentication doesn't work

**Solution:**
1. Verify `NEXT_PUBLIC_SUPABASE_URL` is correct
2. Check Supabase project is active (not paused)
3. Verify API keys are from the correct project
4. Check Supabase dashboard for service status

#### Issue: "OpenAI API errors"

**Symptoms:** Mood classification fails, insights don't generate

**Solution:**
1. Verify `OPENAI_API_KEY` is valid
2. Check OpenAI account has credits
3. Check rate limits not exceeded
4. Verify API key has correct permissions

#### Issue: "Row Level Security policy violation"

**Symptoms:** Database queries fail with permission errors

**Solution:**
1. Verify RLS policies are created (run verify-schema.sql)
2. Check user is authenticated before database operations
3. Ensure `user_id` matches `auth.uid()` in queries
4. Review Supabase logs for specific policy violations

#### Issue: "Build fails on Vercel"

**Symptoms:** Deployment fails during build step

**Solution:**
1. Check build logs in Vercel dashboard
2. Verify `package.json` scripts are correct
3. Test build locally: `npm run build`
4. Check for TypeScript errors
5. Ensure all dependencies are in `package.json`

#### Issue: "Slow API responses"

**Symptoms:** Operations take longer than expected

**Solution:**
1. Check Vercel function region matches Supabase region
2. Verify database indexes exist
3. Monitor OpenAI API response times
4. Check Vercel function logs for cold starts
5. Consider upgrading Vercel plan for better performance

### Getting Help

If you encounter issues not covered here:

1. **Check Logs:**
   - Vercel: Project → Deployments → Click deployment → View Function Logs
   - Supabase: Dashboard → Logs → Select log type
   - Browser: DevTools Console (F12)

2. **Documentation:**
   - Next.js: https://nextjs.org/docs
   - Vercel: https://vercel.com/docs
   - Supabase: https://supabase.com/docs
   - OpenAI: https://platform.openai.com/docs

3. **Support:**
   - Vercel Support: https://vercel.com/support
   - Supabase Support: https://supabase.com/support
   - OpenAI Support: https://help.openai.com

---

## Maintenance

### Regular Tasks

**Weekly:**
- Monitor error rates in Vercel Analytics
- Check OpenAI usage and costs
- Review Supabase database size

**Monthly:**
- Review and rotate API keys if needed
- Check for dependency updates: `npm outdated`
- Review performance metrics

**As Needed:**
- Update dependencies: `npm update`
- Apply Supabase database migrations
- Scale Vercel plan based on usage

### Backup Strategy

**Database Backups:**
- Supabase automatically backs up your database
- Free tier: 7 days of backups
- Pro tier: 30 days of backups
- Access backups: Supabase Dashboard → Database → Backups

**Code Backups:**
- Git repository serves as code backup
- Tag releases: `git tag v1.0.0`
- Keep production branch protected

---

## Security Best Practices

1. **Never commit secrets** to version control
2. **Rotate API keys** every 90 days
3. **Monitor for suspicious activity** in Supabase logs
4. **Keep dependencies updated** for security patches
5. **Use environment-specific keys** (separate dev/prod)
6. **Enable 2FA** on all service accounts (Vercel, Supabase, OpenAI)
7. **Review RLS policies** regularly
8. **Monitor API usage** for anomalies

---

## Rollback Procedure

If a deployment causes issues:

1. **Immediate Rollback:**
   - Go to Vercel project → Deployments
   - Find last working deployment
   - Click "..." → "Promote to Production"

2. **Fix and Redeploy:**
   - Identify issue in logs
   - Fix in code
   - Test locally
   - Push to repository
   - Vercel auto-deploys

3. **Database Rollback:**
   - If schema changes cause issues
   - Restore from Supabase backup
   - Or write migration to revert changes

---

## Success Criteria

Your deployment is successful when:

✅ Application is accessible at production URL
✅ All environment variables validated
✅ Users can sign up and log in
✅ Mood entries save and classify correctly
✅ Transactions save with emotional context
✅ Insights generate successfully
✅ All tests pass
✅ Performance metrics meet targets
✅ No errors in production logs
✅ Security policies enforced

---

**Deployment Complete!** 🎉

Your BudgetBuddy application is now live and helping users understand their emotional spending patterns.
