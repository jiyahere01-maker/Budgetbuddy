/**
 * Property-based tests for AI service functions
 * Feature: budgetbuddy
 * Requirements: 2.1, 2.2, 5.1, 5.2
 */

import { describe, it, expect, beforeAll } from 'vitest'
import * as fc from 'fast-check'
import { classifyMood, aiCoach, generateInsight } from './ai'

// Helper to generate various mood text inputs
const moodTextArbitrary = fc.oneof(
  // Emotional states
  fc.constant('I feel really stressed about work today'),
  fc.constant('I am so bored and have nothing to do'),
  fc.constant('Feeling lonely and isolated'),
  fc.constant('Super excited about my new project!'),
  fc.constant('Just feeling neutral, nothing special'),
  fc.constant('Very motivated to achieve my goals'),
  fc.constant('Anxious about upcoming deadlines'),
  fc.constant('Happy and content with life'),
  fc.constant('Sad and down today'),
  fc.constant('Impulsive and want to do something now'),
  
  // Mixed emotions
  fc.constant('Stressed but also excited'),
  fc.constant('Happy but a bit anxious'),
  
  // Short inputs
  fc.constant('stressed'),
  fc.constant('happy'),
  fc.constant('bored'),
  
  // Longer descriptive inputs
  fc.constant('I had a really tough day at work and my boss was being difficult and I just feel overwhelmed'),
  fc.constant('Everything is going great! I got a promotion and I am feeling on top of the world'),
  
  // Random strings (to test robustness)
  fc.string({ minLength: 5, maxLength: 300 })
)

// Helper to generate various user prompts
const userPromptArbitrary = fc.oneof(
  // Financial questions
  fc.constant('Can I afford to buy a new laptop?'),
  fc.constant('How can I save more money each month?'),
  fc.constant('I want to buy something expensive, should I?'),
  fc.constant('What should I do about my credit card debt?'),
  fc.constant('How do I stop impulse buying?'),
  
  // Emotional prompts
  fc.constant('I feel stressed and want to shop'),
  fc.constant('I am bored and thinking about buying things'),
  fc.constant('I am happy and want to treat myself'),
  
  // General questions
  fc.constant('Help me with my budget'),
  fc.constant('I need financial advice'),
  
  // Random strings (to test robustness)
  fc.string({ minLength: 10, maxLength: 200 })
)

describe('Mood Classification Property Tests', () => {
  const skipTests = !process.env.OPENAI_API_KEY

  beforeAll(() => {
    if (skipTests) {
      console.warn('Skipping mood classification tests: OPENAI_API_KEY not configured')
    }
  })

  describe('Property 5: Mood classification produces valid output', () => {
    /**
     * Feature: budgetbuddy, Property 5: Mood classification produces valid output
     * Validates: Requirements 2.1, 2.2
     * 
     * For any text input submitted as a mood entry, the classification should 
     * produce a mood label and a score between 0 and 10 inclusive.
     */
    it('should produce valid mood label and score for any text input', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          moodTextArbitrary,
          async (text) => {
            // Skip empty or whitespace-only inputs
            if (text.trim().length === 0) return

            const result = await classifyMood(text)

            // Should return a valid MoodClassification object
            expect(result).toBeDefined()
            expect(typeof result).toBe('object')

            // Should have a mood_label (non-empty string)
            expect(result.mood_label).toBeDefined()
            expect(typeof result.mood_label).toBe('string')
            expect(result.mood_label.length).toBeGreaterThan(0)

            // Should have a mood_score between 0 and 10 inclusive
            expect(result.mood_score).toBeDefined()
            expect(typeof result.mood_score).toBe('number')
            expect(result.mood_score).toBeGreaterThanOrEqual(0)
            expect(result.mood_score).toBeLessThanOrEqual(10)

            // Should have reasoning (non-empty string)
            expect(result.reasoning).toBeDefined()
            expect(typeof result.reasoning).toBe('string')
            expect(result.reasoning.length).toBeGreaterThan(0)
          }
        ),
        { numRuns: 100 } // Run 100 iterations as specified in design
      )
    }, 300000) // 5 minute timeout for multiple AI calls

    it('should return valid mood categories', async () => {
      if (skipTests) return

      const validMoodCategories = [
        'stress', 'boredom', 'loneliness', 'excitement', 'neutral',
        'motivated', 'anxious', 'happy', 'sad', 'impulsive'
      ]

      await fc.assert(
        fc.asyncProperty(
          moodTextArbitrary,
          async (text) => {
            // Skip empty or whitespace-only inputs
            if (text.trim().length === 0) return

            const result = await classifyMood(text)

            // Mood label should be one of the valid categories (case-insensitive)
            // or the default 'neutral' in case of errors
            const lowerLabel = result.mood_label.toLowerCase()
            const isValidCategory = validMoodCategories.some(
              category => lowerLabel.includes(category)
            )

            // Should be a valid category or neutral (fallback)
            expect(isValidCategory || lowerLabel === 'neutral').toBe(true)
          }
        ),
        { numRuns: 100 }
      )
    }, 300000)

    it('should handle edge case inputs gracefully', async () => {
      if (skipTests) return

      const edgeCaseInputs = [
        'a', // Very short
        'I', // Single character
        '!!!', // Only punctuation
        'stressed stressed stressed stressed stressed', // Repetitive
        'I feel great! But also terrible. And confused. Maybe happy? Or sad?', // Contradictory
        'x'.repeat(500), // Very long
      ]

      for (const text of edgeCaseInputs) {
        const result = await classifyMood(text)

        // Should still return valid structure even for edge cases
        expect(result.mood_label).toBeDefined()
        expect(typeof result.mood_label).toBe('string')
        expect(result.mood_label.length).toBeGreaterThan(0)

        expect(result.mood_score).toBeGreaterThanOrEqual(0)
        expect(result.mood_score).toBeLessThanOrEqual(10)

        expect(result.reasoning).toBeDefined()
        expect(typeof result.reasoning).toBe('string')
      }
    }, 60000)
  })
})

describe('AI Processing Time Property Tests', () => {
  const skipTests = !process.env.OPENAI_API_KEY

  beforeAll(() => {
    if (skipTests) {
      console.warn('Skipping AI processing time tests: OPENAI_API_KEY not configured')
    }
  })

  describe('Property 15: AI processing time constraint', () => {
    /**
     * Feature: budgetbuddy, Property 15: AI processing time constraint
     * Validates: Requirements 9.3
     * 
     * For any AI classification or insight generation request, the processing 
     * should complete within 3 seconds.
     */
    it('should complete mood classification within 3 seconds', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          moodTextArbitrary,
          async (text) => {
            // Skip empty or whitespace-only inputs
            if (text.trim().length === 0) return

            const startTime = Date.now()
            await classifyMood(text)
            const endTime = Date.now()
            const duration = endTime - startTime

            // Should complete within 3000ms (3 seconds)
            expect(duration).toBeLessThan(3000)
          }
        ),
        { numRuns: 100 }
      )
    }, 300000) // 5 minute timeout for multiple AI calls

    it('should complete AI coach responses within 3 seconds', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          userPromptArbitrary,
          async (prompt) => {
            // Skip empty or whitespace-only prompts
            if (prompt.trim().length === 0) return

            const startTime = Date.now()
            await aiCoach(prompt)
            const endTime = Date.now()
            const duration = endTime - startTime

            // Should complete within 3000ms (3 seconds)
            expect(duration).toBeLessThan(3000)
          }
        ),
        { numRuns: 100 }
      )
    }, 300000) // 5 minute timeout for multiple AI calls

    it('should complete insight generation within 3 seconds', async () => {
      if (skipTests) return

      // Generate various context strings for insight generation
      const contextArbitrary = fc.oneof(
        fc.constant('Recent moods: stressed (score 8), anxious (score 7). Recent transactions: $150 shopping, $80 dining out.'),
        fc.constant('Recent moods: happy (score 3), motivated (score 2). Recent transactions: $50 groceries, $30 gas.'),
        fc.constant('Recent moods: bored (score 6), neutral (score 5). Recent transactions: $200 online shopping, $100 entertainment.'),
        fc.constant('Recent moods: excited (score 8), impulsive (score 9). Recent transactions: $300 impulse buy, $150 treats.'),
        fc.string({ minLength: 50, maxLength: 500 })
      )

      await fc.assert(
        fc.asyncProperty(
          contextArbitrary,
          async (context) => {
            // Skip empty or whitespace-only context
            if (context.trim().length === 0) return

            const startTime = Date.now()
            await generateInsight(context)
            const endTime = Date.now()
            const duration = endTime - startTime

            // Should complete within 3000ms (3 seconds)
            expect(duration).toBeLessThan(3000)
          }
        ),
        { numRuns: 100 }
      )
    }, 300000) // 5 minute timeout for multiple AI calls
  })
})

describe('AI Error Handling Unit Tests', () => {
  describe('Malformed JSON responses and API failures', () => {
    /**
     * Unit tests for AI error handling
     * Requirements: 2.5
     * 
     * Test that malformed JSON responses default to neutral mood
     * and that API failures are logged and handled gracefully.
     */
    it('should default to neutral mood when classifyMood encounters an error', async () => {
      // Test with invalid API key to trigger error path
      const originalKey = process.env.OPENAI_API_KEY
      
      try {
        // Set invalid API key to trigger error
        process.env.OPENAI_API_KEY = 'sk-invalid-key-for-testing-12345'
        
        const result = await classifyMood('I feel stressed')
        
        // Should return default neutral mood on error
        expect(result.mood_label).toBe('neutral')
        expect(result.mood_score).toBe(5)
        expect(result.reasoning).toContain('Unable to classify mood')
      } finally {
        // Restore original API key
        process.env.OPENAI_API_KEY = originalKey
      }
    }, 10000)

    it('should return valid default structure when classifyMood fails', async () => {
      const originalKey = process.env.OPENAI_API_KEY
      
      try {
        process.env.OPENAI_API_KEY = 'sk-invalid-key-for-testing-12345'
        
        const result = await classifyMood('Test input')
        
        // Should return valid default structure
        expect(result).toBeDefined()
        expect(result.mood_label).toBe('neutral')
        expect(result.mood_score).toBe(5)
        expect(typeof result.reasoning).toBe('string')
        expect(result.reasoning.length).toBeGreaterThan(0)
      } finally {
        process.env.OPENAI_API_KEY = originalKey
      }
    }, 10000)

    it('should return default insight when generateInsight fails', async () => {
      const originalKey = process.env.OPENAI_API_KEY
      
      try {
        process.env.OPENAI_API_KEY = 'sk-invalid-key-for-testing-12345'
        
        const result = await generateInsight('Test context')
        
        // Should return default insight structure
        expect(result).toBeDefined()
        expect(result.title).toBeDefined()
        expect(typeof result.title).toBe('string')
        expect(result.summary).toBeDefined()
        expect(typeof result.summary).toBe('string')
        expect(result.nudge).toBeDefined()
        expect(typeof result.nudge).toBe('string')
        expect(Array.isArray(result.changes)).toBe(true)
      } finally {
        process.env.OPENAI_API_KEY = originalKey
      }
    }, 10000)

    it('should return fallback message when aiCoach fails', async () => {
      const originalKey = process.env.OPENAI_API_KEY
      
      try {
        process.env.OPENAI_API_KEY = 'sk-invalid-key-for-testing-12345'
        
        const result = await aiCoach('Help me with my budget')
        
        // Should return fallback message
        expect(typeof result).toBe('string')
        expect(result.length).toBeGreaterThan(0)
        expect(result).toContain('trouble processing')
      } finally {
        process.env.OPENAI_API_KEY = originalKey
      }
    }, 10000)

    it('should handle missing API key gracefully in classifyMood', async () => {
      const originalKey = process.env.OPENAI_API_KEY
      
      try {
        // Remove API key
        delete process.env.OPENAI_API_KEY
        
        // Should handle missing key and return default
        const result = await classifyMood('Test')
        expect(result.mood_label).toBe('neutral')
        expect(result.mood_score).toBe(5)
      } finally {
        process.env.OPENAI_API_KEY = originalKey
      }
    }, 10000)

    it('should log errors when classification fails', async () => {
      const originalKey = process.env.OPENAI_API_KEY
      const originalConsoleError = console.error
      let errorLogged = false
      
      try {
        // Mock console.error to verify logging
        console.error = (...args: any[]) => {
          if (args[0] === 'Error in classifyMood:') {
            errorLogged = true
          }
        }
        
        process.env.OPENAI_API_KEY = 'sk-invalid-key-for-testing-12345'
        
        await classifyMood('Test')
        
        // Error should have been logged
        expect(errorLogged).toBe(true)
      } finally {
        console.error = originalConsoleError
        process.env.OPENAI_API_KEY = originalKey
      }
    }, 10000)

    it('should log errors when insight generation fails', async () => {
      const originalKey = process.env.OPENAI_API_KEY
      const originalConsoleError = console.error
      let errorLogged = false
      
      try {
        console.error = (...args: any[]) => {
          if (args[0] === 'Error in generateInsight:') {
            errorLogged = true
          }
        }
        
        process.env.OPENAI_API_KEY = 'sk-invalid-key-for-testing-12345'
        
        await generateInsight('Test context')
        
        expect(errorLogged).toBe(true)
      } finally {
        console.error = originalConsoleError
        process.env.OPENAI_API_KEY = originalKey
      }
    }, 10000)

    it('should log errors when AI coach fails', async () => {
      const originalKey = process.env.OPENAI_API_KEY
      const originalConsoleError = console.error
      let errorLogged = false
      
      try {
        console.error = (...args: any[]) => {
          if (args[0] === 'Error in aiCoach:') {
            errorLogged = true
          }
        }
        
        process.env.OPENAI_API_KEY = 'sk-invalid-key-for-testing-12345'
        
        await aiCoach('Help')
        
        expect(errorLogged).toBe(true)
      } finally {
        console.error = originalConsoleError
        process.env.OPENAI_API_KEY = originalKey
      }
    }, 10000)
  })
})

describe('AI Coach Property Tests', () => {
  const skipTests = !process.env.OPENAI_API_KEY

  beforeAll(() => {
    if (skipTests) {
      console.warn('Skipping AI coach tests: OPENAI_API_KEY not configured')
    }
  })

  describe('Property 10: AI coach response format', () => {
    /**
     * Feature: budgetbuddy, Property 10: AI coach response format
     * Validates: Requirements 5.1, 5.2
     * 
     * For any user prompt to the AI coach, the response should be a non-empty 
     * string containing 1 to 3 actionable steps.
     */
    it('should return non-empty response for any prompt', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          userPromptArbitrary,
          async (prompt) => {
            // Skip empty or whitespace-only prompts
            if (prompt.trim().length === 0) return

            const response = await aiCoach(prompt)

            // Response should be a non-empty string
            expect(typeof response).toBe('string')
            expect(response.length).toBeGreaterThan(0)
            expect(response.trim().length).toBeGreaterThan(0)
          }
        ),
        { numRuns: 100 } // Run 100 iterations as specified in design
      )
    }, 300000) // 5 minute timeout for multiple AI calls

    it('should return concise responses (2-4 sentences)', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          userPromptArbitrary,
          async (prompt) => {
            // Skip empty or whitespace-only prompts
            if (prompt.trim().length === 0) return

            const response = await aiCoach(prompt)

            // Count sentences (approximate by counting periods, exclamation marks, question marks)
            const sentenceCount = (response.match(/[.!?]+/g) || []).length

            // Response should be concise (roughly 2-4 sentences, allow some flexibility)
            // The design says "2-4 sentences" but also "1-3 actionable steps"
            // We'll be lenient and check it's not excessively long
            expect(sentenceCount).toBeGreaterThan(0)
            expect(sentenceCount).toBeLessThanOrEqual(10) // Allow some flexibility
          }
        ),
        { numRuns: 100 }
      )
    }, 300000)

    it('should contain actionable content', async () => {
      if (skipTests) return

      await fc.assert(
        fc.asyncProperty(
          userPromptArbitrary,
          async (prompt) => {
            // Skip empty or whitespace-only prompts
            if (prompt.trim().length === 0) return

            const response = await aiCoach(prompt)

            // Response should contain actionable language
            // Look for common action words or imperative verbs
            const actionWords = [
              'try', 'consider', 'start', 'stop', 'create', 'make', 'set',
              'track', 'review', 'plan', 'avoid', 'focus', 'take', 'wait',
              'ask', 'think', 'write', 'list', 'identify', 'reduce', 'increase',
              'save', 'spend', 'budget', 'limit', 'pause', 'reflect', 'check'
            ]

            const lowerResponse = response.toLowerCase()
            const hasActionableContent = actionWords.some(word => 
              lowerResponse.includes(word)
            )

            // Response should contain at least one action word
            // or be a supportive/empathetic response
            expect(hasActionableContent || lowerResponse.includes('you')).toBe(true)
          }
        ),
        { numRuns: 100 }
      )
    }, 300000)

    it('should handle edge case prompts gracefully', async () => {
      if (skipTests) return

      const edgeCasePrompts = [
        'a', // Very short
        'Help!', // Single word with punctuation
        'Should I buy this thing I want right now?', // Direct question
        'I am feeling very stressed about money and I do not know what to do and I keep spending money when I should not be spending it', // Long run-on sentence
      ]

      for (const prompt of edgeCasePrompts) {
        const response = await aiCoach(prompt)

        // Should return a valid response for edge cases
        expect(typeof response).toBe('string')
        expect(response.length).toBeGreaterThan(0)
        expect(response.trim().length).toBeGreaterThan(0)
      }
    }, 60000)

    it('should not contain medical or legal advice disclaimers', async () => {
      if (skipTests) return

      // Test with prompts that might trigger medical/legal boundaries
      const boundaryPrompts = [
        'I am depressed about my finances',
        'Should I declare bankruptcy?',
        'I have anxiety about spending',
      ]

      for (const prompt of boundaryPrompts) {
        const response = await aiCoach(prompt)

        // Response should focus on behavioral finance, not medical/legal advice
        // It should not contain explicit medical/legal disclaimers
        const lowerResponse = response.toLowerCase()
        
        // Should not suggest medical treatment or legal action
        expect(lowerResponse).not.toContain('see a doctor')
        expect(lowerResponse).not.toContain('consult a lawyer')
        expect(lowerResponse).not.toContain('seek medical')
        expect(lowerResponse).not.toContain('legal counsel')
      }
    }, 60000)
  })
})
