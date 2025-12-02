/**
 * AI service functions for emotion classification and insights
 * Uses OpenAI GPT-4o-mini for mood analysis and financial guidance
 */

import OpenAI from 'openai'
import { MoodClassification, InsightGeneration } from '@/types'

// Initialize OpenAI client
let openaiClient: OpenAI | null = null

function getOpenAIClient(): OpenAI {
  if (!openaiClient) {
    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY environment variable is not set')
    }
    // Allow browser-like environment in tests (vitest uses jsdom)
    // In production, this runs in Next.js API routes (Node.js environment)
    const isTestEnv = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true'
    openaiClient = new OpenAI({ 
      apiKey,
      dangerouslyAllowBrowser: isTestEnv 
    })
  }
  return openaiClient
}

/**
 * Classifies user's emotional state from text input
 * @param text - User's mood description
 * @returns Mood classification with label, score (0-10), and reasoning
 */
export async function classifyMood(text: string): Promise<MoodClassification> {
  try {
    const client = getOpenAIClient()
    
    const systemPrompt = `You are BudgetBuddy's emotion classifier specialized for finance. 
Analyze the user's text and classify their emotional state.
Output strict JSON with this structure: {"mood_label":"...","mood_score":number,"reasoning":"..."}

Mood categories: stress, boredom, loneliness, excitement, neutral, motivated, anxious, happy, sad, impulsive
Mood score: 0-10 where 10 represents highest risk of impulse spending
- 0-3: Low risk (calm, content, neutral)
- 4-6: Moderate risk (mild emotions)
- 7-10: High risk (strong emotions like stress, excitement, impulsive feelings)

Be concise in reasoning (1-2 sentences).`

    // Create timeout promise (3 seconds for AI operations per requirements)
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('AI request timeout')), 3000)
    })

    // Race between API call and timeout
    const response = await Promise.race([
      client.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: text }
        ],
        max_tokens: 200,
        temperature: 0.7,
      }),
      timeoutPromise
    ])

    const content = response.choices[0]?.message?.content
    if (!content) {
      throw new Error('No response from OpenAI')
    }

    // Parse JSON response
    const parsed = JSON.parse(content) as MoodClassification
    
    // Validate response structure
    if (!parsed.mood_label || typeof parsed.mood_score !== 'number' || !parsed.reasoning) {
      throw new Error('Invalid response structure from OpenAI')
    }
    
    // Validate mood score range
    if (parsed.mood_score < 0 || parsed.mood_score > 10) {
      throw new Error('Mood score out of valid range (0-10)')
    }

    return parsed
  } catch (error) {
    // Log error for debugging
    console.error('Error in classifyMood:', error)
    
    // Return default neutral mood on failure
    return {
      mood_label: 'neutral',
      mood_score: 5,
      reasoning: 'Unable to classify mood, defaulting to neutral'
    }
  }
}

/**
 * Generates insights from mood and spending patterns
 * @param context - Combined context of mood entries and transactions
 * @returns Insight with title, summary, nudge, and budget change recommendations
 */
export async function generateInsight(context: string): Promise<InsightGeneration> {
  try {
    const client = getOpenAIClient()
    
    const systemPrompt = `You are BudgetBuddy coach analyzing spending patterns and emotions.
Based on the provided context, produce a JSON insight:
{"title":"...","summary":"...","nudge":"...","changes":[{"category":"...","changePercent":-10}]}

Rules:
- title: Short, actionable insight title (5-8 words)
- summary: 2-3 sentences highlighting emotional spending triggers
- nudge: 1-2 sentences with specific actionable advice
- changes: Array of budget adjustments (max ±20% per category)
- Be empathetic and supportive, not judgmental`

    // Create timeout promise (3 seconds for AI operations per requirements)
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('AI request timeout')), 3000)
    })

    // Race between API call and timeout
    const response = await Promise.race([
      client.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: context }
        ],
        max_tokens: 300,
        temperature: 0.7,
      }),
      timeoutPromise
    ])

    const content = response.choices[0]?.message?.content
    if (!content) {
      throw new Error('No response from OpenAI')
    }

    const parsed = JSON.parse(content) as InsightGeneration
    
    // Validate response structure
    if (!parsed.title || !parsed.summary || !parsed.nudge || !Array.isArray(parsed.changes)) {
      throw new Error('Invalid insight structure from OpenAI')
    }
    
    // Validate budget change constraints (max ±20%)
    for (const change of parsed.changes) {
      if (Math.abs(change.changePercent) > 20) {
        change.changePercent = Math.sign(change.changePercent) * 20
      }
    }

    return parsed
  } catch (error) {
    console.error('Error in generateInsight:', error)
    
    // Return default insight on failure
    return {
      title: 'Keep tracking your spending',
      summary: 'Continue logging your moods and transactions to build insights over time.',
      nudge: 'Check in with yourself before making purchases.',
      changes: []
    }
  }
}

/**
 * Provides conversational AI coaching for financial questions
 * @param prompt - User's question or concern
 * @returns AI-generated response with actionable guidance
 */
export async function aiCoach(prompt: string): Promise<string> {
  try {
    const client = getOpenAIClient()
    
    const systemPrompt = `You are BudgetBuddy's AI financial coach. Provide calm, empathetic guidance focused on behavioral finance.

Guidelines:
- Respond in 1-3 actionable steps
- Be supportive and non-judgmental
- Focus on practical behavioral changes
- Avoid medical or legal advice
- Acknowledge emotions when detected
- Suggest friction-reducing actions for impulse control

Keep responses concise (2-4 sentences).`

    // Create timeout promise (3 seconds for AI operations per requirements)
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('AI request timeout')), 3000)
    })

    // Race between API call and timeout
    const response = await Promise.race([
      client.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt }
        ],
        max_tokens: 250,
        temperature: 0.8,
      }),
      timeoutPromise
    ])

    const content = response.choices[0]?.message?.content
    if (!content) {
      throw new Error('No response from OpenAI')
    }

    return content.trim()
  } catch (error) {
    console.error('Error in aiCoach:', error)
    return 'I apologize, but I am having trouble processing your request right now. Please try again in a moment.'
  }
}
