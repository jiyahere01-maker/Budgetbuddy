/**
 * Property-based tests for risk detection and intervention
 * Feature: budgetbuddy
 * Requirements: 7.1, 7.2, 7.3
 */

import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { 
  isHighRiskMood, 
  getRiskLevel, 
  assessRisk, 
  getAlternativeActivities,
  getCooldownMessage,
  calculateBudgetAdjustment,
  applyBudgetAdjustment,
  isWithinAdjustedBudget
} from './riskDetection'
import { MoodEntry } from '@/types'

// Arbitrary for generating mood scores (0-10)
const moodScoreArbitrary = fc.integer({ min: 0, max: 10 })

// Arbitrary for generating mood labels
const moodLabelArbitrary = fc.oneof(
  fc.constant('stress'),
  fc.constant('boredom'),
  fc.constant('loneliness'),
  fc.constant('excitement'),
  fc.constant('neutral'),
  fc.constant('motivated'),
  fc.constant('anxious'),
  fc.constant('happy'),
  fc.constant('sad'),
  fc.constant('impulsive')
)

// Arbitrary for generating complete mood entries
const moodEntryArbitrary = fc.record({
  mood_score: moodScoreArbitrary,
  mood_label: moodLabelArbitrary,
  note: fc.option(fc.string({ minLength: 1, maxLength: 200 }), { nil: undefined })
})

describe('Risk Detection Property Tests', () => {
  describe('Property 11: High mood scores trigger risk flagging', () => {
    /**
     * Feature: budgetbuddy, Property 11: High mood scores trigger risk flagging
     * Validates: Requirements 7.1
     * 
     * For any mood entry with score greater than 7, the user should be flagged 
     * as high-risk for impulse spending.
     */
    it('should flag mood scores > 7 as high-risk', () => {
      fc.assert(
        fc.property(
          moodScoreArbitrary,
          (moodScore) => {
            const isHighRisk = isHighRiskMood(moodScore)
            
            // Mood scores > 7 should be flagged as high-risk
            if (moodScore > 7) {
              expect(isHighRisk).toBe(true)
            } else {
              expect(isHighRisk).toBe(false)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should categorize risk levels correctly', () => {
      fc.assert(
        fc.property(
          moodScoreArbitrary,
          (moodScore) => {
            const riskLevel = getRiskLevel(moodScore)
            
            // Verify risk level categorization
            if (moodScore <= 3) {
              expect(riskLevel).toBe('low')
            } else if (moodScore <= 6) {
              expect(riskLevel).toBe('moderate')
            } else {
              expect(riskLevel).toBe('high')
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should include high-risk flag in risk assessment', () => {
      fc.assert(
        fc.property(
          moodEntryArbitrary,
          (moodEntry) => {
            const assessment = assessRisk(moodEntry)
            
            // Assessment should have isHighRisk property
            expect(assessment).toHaveProperty('isHighRisk')
            expect(typeof assessment.isHighRisk).toBe('boolean')
            
            // High-risk flag should match mood score > 7
            if (moodEntry.mood_score > 7) {
              expect(assessment.isHighRisk).toBe(true)
              expect(assessment.riskLevel).toBe('high')
            } else {
              expect(assessment.isHighRisk).toBe(false)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should handle boundary cases correctly', () => {
      // Test exact boundary: score = 7 should NOT be high-risk (> 7 means 8+)
      const boundaryMood: MoodEntry = {
        mood_score: 7,
        mood_label: 'stress',
        note: 'Feeling stressed'
      }
      
      const assessment = assessRisk(boundaryMood)
      expect(assessment.isHighRisk).toBe(false)
      expect(assessment.riskLevel).toBe('high') // Still high risk level, but not flagged
      
      // Test score = 8 should be high-risk
      const highRiskMood: MoodEntry = {
        mood_score: 8,
        mood_label: 'stress',
        note: 'Very stressed'
      }
      
      const highAssessment = assessRisk(highRiskMood)
      expect(highAssessment.isHighRisk).toBe(true)
      expect(highAssessment.riskLevel).toBe('high')
    })
  })

  describe('Property 12: High-risk users receive cooldown suggestions', () => {
    /**
     * Feature: budgetbuddy, Property 12: High-risk users receive cooldown suggestions
     * Validates: Requirements 7.2, 7.3
     * 
     * For any user flagged as high-risk who attempts a transaction, the system 
     * should suggest a 24-hour cooldown period with alternative activities.
     */
    it('should suggest cooldown for high-risk moods', () => {
      fc.assert(
        fc.property(
          moodEntryArbitrary,
          (moodEntry) => {
            const assessment = assessRisk(moodEntry)
            
            // High-risk moods should suggest cooldown
            if (moodEntry.mood_score > 7) {
              expect(assessment.shouldSuggestCooldown).toBe(true)
              expect(assessment.cooldownHours).toBe(24)
            } else {
              expect(assessment.shouldSuggestCooldown).toBe(false)
              expect(assessment.cooldownHours).toBe(0)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should provide alternative activities for high-risk moods', () => {
      fc.assert(
        fc.property(
          moodEntryArbitrary,
          (moodEntry) => {
            const assessment = assessRisk(moodEntry)
            
            // High-risk moods should have alternative activities
            if (moodEntry.mood_score > 7) {
              expect(assessment.alternativeActivities).toBeDefined()
              expect(Array.isArray(assessment.alternativeActivities)).toBe(true)
              expect(assessment.alternativeActivities.length).toBeGreaterThan(0)
              
              // Each activity should be a non-empty string
              assessment.alternativeActivities.forEach(activity => {
                expect(typeof activity).toBe('string')
                expect(activity.length).toBeGreaterThan(0)
              })
            } else {
              // Low/moderate risk should have empty activities array
              expect(assessment.alternativeActivities).toEqual([])
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should generate cooldown messages for high-risk assessments', () => {
      fc.assert(
        fc.property(
          moodEntryArbitrary,
          (moodEntry) => {
            const assessment = assessRisk(moodEntry)
            const message = getCooldownMessage(assessment)
            
            // High-risk should generate a message
            if (assessment.shouldSuggestCooldown) {
              expect(message.length).toBeGreaterThan(0)
              expect(message).toContain('24')
              expect(message).toContain('hours')
            } else {
              // Low/moderate risk should have empty message
              expect(message).toBe('')
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should provide mood-specific alternative activities', () => {
      const moodLabels = ['stress', 'anxious', 'boredom', 'excitement', 'impulsive', 'loneliness', 'sad']
      
      moodLabels.forEach(moodLabel => {
        const activities = getAlternativeActivities(moodLabel)
        
        // Should return an array of activities
        expect(Array.isArray(activities)).toBe(true)
        expect(activities.length).toBeGreaterThan(0)
        
        // Activities should be unique
        const uniqueActivities = new Set(activities)
        expect(uniqueActivities.size).toBe(activities.length)
        
        // Each activity should be a meaningful string
        activities.forEach(activity => {
          expect(typeof activity).toBe('string')
          expect(activity.length).toBeGreaterThan(10) // Meaningful activity description
        })
      })
    })

    it('should provide default activities for unknown mood labels', () => {
      const unknownMoods = ['unknown', 'random', 'test', '']
      
      unknownMoods.forEach(moodLabel => {
        const activities = getAlternativeActivities(moodLabel)
        
        // Should still return activities (defaults)
        expect(Array.isArray(activities)).toBe(true)
        expect(activities.length).toBeGreaterThan(0)
      })
    })

    it('should include cooldown hours in assessment', () => {
      fc.assert(
        fc.property(
          moodEntryArbitrary,
          (moodEntry) => {
            const assessment = assessRisk(moodEntry)
            
            // Cooldown hours should be defined
            expect(assessment).toHaveProperty('cooldownHours')
            expect(typeof assessment.cooldownHours).toBe('number')
            expect(assessment.cooldownHours).toBeGreaterThanOrEqual(0)
            
            // Should be 24 for high-risk, 0 otherwise
            if (moodEntry.mood_score > 7) {
              expect(assessment.cooldownHours).toBe(24)
            } else {
              expect(assessment.cooldownHours).toBe(0)
            }
          }
        ),
        { numRuns: 100 }
      )
    })
  })

  describe('Risk Assessment Structure', () => {
    it('should return complete risk assessment structure', () => {
      fc.assert(
        fc.property(
          moodEntryArbitrary,
          (moodEntry) => {
            const assessment = assessRisk(moodEntry)
            
            // Verify all required fields are present
            expect(assessment).toHaveProperty('isHighRisk')
            expect(assessment).toHaveProperty('riskLevel')
            expect(assessment).toHaveProperty('shouldSuggestCooldown')
            expect(assessment).toHaveProperty('cooldownHours')
            expect(assessment).toHaveProperty('alternativeActivities')
            
            // Verify types
            expect(typeof assessment.isHighRisk).toBe('boolean')
            expect(['low', 'moderate', 'high']).toContain(assessment.riskLevel)
            expect(typeof assessment.shouldSuggestCooldown).toBe('boolean')
            expect(typeof assessment.cooldownHours).toBe('number')
            expect(Array.isArray(assessment.alternativeActivities)).toBe(true)
          }
        ),
        { numRuns: 100 }
      )
    })
  })

  describe('Property 13: Adaptive budgeting based on mood', () => {
    /**
     * Feature: budgetbuddy, Property 13: Adaptive budgeting based on mood
     * Validates: Requirements 7.4, 7.5
     * 
     * For any user with stressed or anxious mood state, spending limits should be 
     * tightened; for happy or motivated states, small treat purchases should be 
     * allowed within limits.
     */
    it('should tighten spending limits for stressed or anxious moods', () => {
      fc.assert(
        fc.property(
          moodScoreArbitrary,
          fc.oneof(fc.constant('stress'), fc.constant('anxious')),
          (moodScore, moodLabel) => {
            const moodEntry: MoodEntry = {
              mood_score: moodScore,
              mood_label: moodLabel,
              note: 'Test mood'
            }
            
            const adjustment = calculateBudgetAdjustment(moodEntry)
            
            // Stressed/anxious moods should tighten limits
            expect(adjustment.shouldTightenLimits).toBe(true)
            expect(adjustment.shouldAllowTreats).toBe(false)
            
            // Limit multiplier should be less than 1 (tightened)
            expect(adjustment.limitMultiplier).toBeLessThan(1.0)
            expect(adjustment.limitMultiplier).toBeGreaterThan(0)
            
            // Treat budget should be 0
            expect(adjustment.treatBudget).toBe(0)
            
            // Should have reasoning
            expect(adjustment.reasoning.length).toBeGreaterThan(0)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should allow treat purchases for happy or motivated moods (non-high-risk)', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 7 }), // Non-high-risk scores only
          fc.oneof(fc.constant('happy'), fc.constant('motivated')),
          (moodScore, moodLabel) => {
            const moodEntry: MoodEntry = {
              mood_score: moodScore,
              mood_label: moodLabel,
              note: 'Test mood'
            }
            
            const adjustment = calculateBudgetAdjustment(moodEntry)
            
            // Happy/motivated moods should allow treats
            expect(adjustment.shouldAllowTreats).toBe(true)
            expect(adjustment.shouldTightenLimits).toBe(false)
            
            // Limit multiplier should be 1.0 (no change to base limit)
            expect(adjustment.limitMultiplier).toBe(1.0)
            
            // Treat budget should be positive
            expect(adjustment.treatBudget).toBeGreaterThan(0)
            
            // Should have reasoning
            expect(adjustment.reasoning.length).toBeGreaterThan(0)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should not allow treats for high-risk happy/motivated moods', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 8, max: 10 }), // High-risk scores
          fc.oneof(fc.constant('happy'), fc.constant('motivated')),
          (moodScore, moodLabel) => {
            const moodEntry: MoodEntry = {
              mood_score: moodScore,
              mood_label: moodLabel,
              note: 'Test mood'
            }
            
            const adjustment = calculateBudgetAdjustment(moodEntry)
            
            // High-risk moods should tighten limits even if happy/motivated
            expect(adjustment.shouldTightenLimits).toBe(true)
            expect(adjustment.shouldAllowTreats).toBe(false)
            expect(adjustment.treatBudget).toBe(0)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should apply budget adjustments correctly', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 10, max: 1000, noNaN: true }), // Base limit
          moodEntryArbitrary,
          (baseLimit, moodEntry) => {
            const adjustment = calculateBudgetAdjustment(moodEntry)
            const adjustedLimit = applyBudgetAdjustment(baseLimit, adjustment)
            
            // Adjusted limit should be positive
            expect(adjustedLimit).toBeGreaterThan(0)
            
            // If tightening, adjusted should be less than base
            if (adjustment.shouldTightenLimits) {
              expect(adjustedLimit).toBeLessThan(baseLimit)
              expect(adjustedLimit).toBeCloseTo(baseLimit * adjustment.limitMultiplier, 2)
            }
            
            // If allowing treats, adjusted should be greater than base
            if (adjustment.shouldAllowTreats) {
              expect(adjustedLimit).toBeGreaterThan(baseLimit)
              expect(adjustedLimit).toBeCloseTo(baseLimit + adjustment.treatBudget, 2)
            }
            
            // If neither, adjusted should equal base
            if (!adjustment.shouldTightenLimits && !adjustment.shouldAllowTreats) {
              expect(adjustedLimit).toBe(baseLimit)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should correctly determine if transaction is within adjusted budget', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 10, max: 1000, noNaN: true }), // Base limit
          fc.float({ min: 1, max: 1500, noNaN: true }), // Transaction amount
          moodEntryArbitrary,
          (baseLimit, amount, moodEntry) => {
            const adjustment = calculateBudgetAdjustment(moodEntry)
            const adjustedLimit = applyBudgetAdjustment(baseLimit, adjustment)
            const isWithin = isWithinAdjustedBudget(amount, baseLimit, adjustment)
            
            // Should match comparison with adjusted limit
            if (amount <= adjustedLimit) {
              expect(isWithin).toBe(true)
            } else {
              expect(isWithin).toBe(false)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should have consistent limit multipliers for stress/anxiety levels', () => {
      fc.assert(
        fc.property(
          moodScoreArbitrary,
          fc.oneof(fc.constant('stress'), fc.constant('anxious')),
          (moodScore, moodLabel) => {
            const moodEntry: MoodEntry = {
              mood_score: moodScore,
              mood_label: moodLabel,
              note: 'Test'
            }
            
            const adjustment = calculateBudgetAdjustment(moodEntry)
            
            // Verify multiplier ranges based on score
            if (moodScore <= 3) {
              expect(adjustment.limitMultiplier).toBe(0.9)
            } else if (moodScore <= 6) {
              expect(adjustment.limitMultiplier).toBe(0.8)
            } else {
              expect(adjustment.limitMultiplier).toBe(0.7)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should have consistent treat budgets for happy/motivated moods', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 7 }), // Non-high-risk only
          fc.oneof(fc.constant('happy'), fc.constant('motivated')),
          (moodScore, moodLabel) => {
            const moodEntry: MoodEntry = {
              mood_score: moodScore,
              mood_label: moodLabel,
              note: 'Test'
            }
            
            const adjustment = calculateBudgetAdjustment(moodEntry)
            
            // Verify treat budget ranges based on score
            if (moodScore <= 3) {
              expect(adjustment.treatBudget).toBe(25)
            } else if (moodScore <= 6) {
              expect(adjustment.treatBudget).toBe(15)
            } else {
              expect(adjustment.treatBudget).toBe(10)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should return complete budget adjustment structure', () => {
      fc.assert(
        fc.property(
          moodEntryArbitrary,
          (moodEntry) => {
            const adjustment = calculateBudgetAdjustment(moodEntry)
            
            // Verify all required fields are present
            expect(adjustment).toHaveProperty('shouldTightenLimits')
            expect(adjustment).toHaveProperty('shouldAllowTreats')
            expect(adjustment).toHaveProperty('limitMultiplier')
            expect(adjustment).toHaveProperty('treatBudget')
            expect(adjustment).toHaveProperty('reasoning')
            
            // Verify types
            expect(typeof adjustment.shouldTightenLimits).toBe('boolean')
            expect(typeof adjustment.shouldAllowTreats).toBe('boolean')
            expect(typeof adjustment.limitMultiplier).toBe('number')
            expect(typeof adjustment.treatBudget).toBe('number')
            expect(typeof adjustment.reasoning).toBe('string')
            
            // Verify constraints
            expect(adjustment.limitMultiplier).toBeGreaterThan(0)
            expect(adjustment.treatBudget).toBeGreaterThanOrEqual(0)
            expect(adjustment.reasoning.length).toBeGreaterThan(0)
          }
        ),
        { numRuns: 100 }
      )
    })
  })
})

describe('Adaptive Budgeting Property Tests', () => {
  describe('Property 13: Adaptive budgeting based on mood', () => {
    /**
     * Feature: budgetbuddy, Property 13: Adaptive budgeting based on mood
     * Validates: Requirements 7.4, 7.5
     * 
     * For any user with stressed or anxious mood state, spending limits should be tightened;
     * for happy or motivated states, small treat purchases should be allowed within limits.
     */
    it('should tighten limits for stressed or anxious moods', () => {
      fc.assert(
        fc.property(
          moodScoreArbitrary,
          fc.oneof(fc.constant('stress'), fc.constant('anxious')),
          (moodScore, moodLabel) => {
            const moodEntry: MoodEntry = {
              mood_score: moodScore,
              mood_label: moodLabel,
              note: 'Test mood'
            }
            
            const adjustment = calculateBudgetAdjustment(moodEntry)
            
            // Should tighten limits for stressed/anxious moods
            expect(adjustment.shouldTightenLimits).toBe(true)
            expect(adjustment.shouldAllowTreats).toBe(false)
            
            // Limit multiplier should be less than 1 (tightened)
            expect(adjustment.limitMultiplier).toBeLessThan(1.0)
            expect(adjustment.limitMultiplier).toBeGreaterThan(0)
            
            // No treat budget for stressed/anxious
            expect(adjustment.treatBudget).toBe(0)
            
            // Should have reasoning
            expect(adjustment.reasoning).toBeDefined()
            expect(adjustment.reasoning.length).toBeGreaterThan(0)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should allow treats for happy or motivated moods (non-high-risk)', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 7 }), // Only non-high-risk scores
          fc.oneof(fc.constant('happy'), fc.constant('motivated')),
          (moodScore, moodLabel) => {
            const moodEntry: MoodEntry = {
              mood_score: moodScore,
              mood_label: moodLabel,
              note: 'Test mood'
            }
            
            const adjustment = calculateBudgetAdjustment(moodEntry)
            
            // Should allow treats for happy/motivated moods
            expect(adjustment.shouldAllowTreats).toBe(true)
            expect(adjustment.shouldTightenLimits).toBe(false)
            
            // Limit multiplier should be 1.0 (no tightening)
            expect(adjustment.limitMultiplier).toBe(1.0)
            
            // Should have positive treat budget
            expect(adjustment.treatBudget).toBeGreaterThan(0)
            
            // Should have reasoning
            expect(adjustment.reasoning).toBeDefined()
            expect(adjustment.reasoning.length).toBeGreaterThan(0)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should not allow treats for high-risk happy/motivated moods', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 8, max: 10 }), // High-risk scores
          fc.oneof(fc.constant('happy'), fc.constant('motivated')),
          (moodScore, moodLabel) => {
            const moodEntry: MoodEntry = {
              mood_score: moodScore,
              mood_label: moodLabel,
              note: 'Test mood'
            }
            
            const adjustment = calculateBudgetAdjustment(moodEntry)
            
            // High-risk should tighten limits even for happy/motivated
            expect(adjustment.shouldTightenLimits).toBe(true)
            expect(adjustment.shouldAllowTreats).toBe(false)
            
            // Limit multiplier should be less than 1
            expect(adjustment.limitMultiplier).toBeLessThan(1.0)
            
            // No treat budget for high-risk
            expect(adjustment.treatBudget).toBe(0)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should apply budget adjustments correctly', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 10, max: 1000, noNaN: true }), // Base limit
          moodEntryArbitrary,
          (baseLimit, moodEntry) => {
            const adjustment = calculateBudgetAdjustment(moodEntry)
            const adjustedLimit = applyBudgetAdjustment(baseLimit, adjustment)
            
            // Adjusted limit should be positive
            expect(adjustedLimit).toBeGreaterThan(0)
            
            // If tightening, adjusted should be less than base
            if (adjustment.shouldTightenLimits) {
              expect(adjustedLimit).toBeLessThan(baseLimit)
              expect(adjustedLimit).toBeCloseTo(baseLimit * adjustment.limitMultiplier, 2)
            }
            
            // If allowing treats, adjusted should be greater than base
            if (adjustment.shouldAllowTreats) {
              expect(adjustedLimit).toBeGreaterThan(baseLimit)
              expect(adjustedLimit).toBeCloseTo(baseLimit + adjustment.treatBudget, 2)
            }
            
            // If neither, should be equal to base
            if (!adjustment.shouldTightenLimits && !adjustment.shouldAllowTreats) {
              expect(adjustedLimit).toBe(baseLimit)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should correctly determine if transaction is within adjusted budget', () => {
      fc.assert(
        fc.property(
          fc.float({ min: 10, max: 1000, noNaN: true }), // Base limit
          fc.float({ min: 1, max: 1500, noNaN: true }), // Transaction amount
          moodEntryArbitrary,
          (baseLimit, amount, moodEntry) => {
            const adjustment = calculateBudgetAdjustment(moodEntry)
            const adjustedLimit = applyBudgetAdjustment(baseLimit, adjustment)
            const isWithin = isWithinAdjustedBudget(amount, baseLimit, adjustment)
            
            // Should match comparison with adjusted limit
            if (amount <= adjustedLimit) {
              expect(isWithin).toBe(true)
            } else {
              expect(isWithin).toBe(false)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should have valid limit multipliers', () => {
      fc.assert(
        fc.property(
          moodEntryArbitrary,
          (moodEntry) => {
            const adjustment = calculateBudgetAdjustment(moodEntry)
            
            // Limit multiplier should be positive
            expect(adjustment.limitMultiplier).toBeGreaterThan(0)
            
            // Limit multiplier should be reasonable (between 0.5 and 1.5)
            expect(adjustment.limitMultiplier).toBeGreaterThanOrEqual(0.5)
            expect(adjustment.limitMultiplier).toBeLessThanOrEqual(1.5)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should have reasonable treat budgets', () => {
      fc.assert(
        fc.property(
          moodEntryArbitrary,
          (moodEntry) => {
            const adjustment = calculateBudgetAdjustment(moodEntry)
            
            // Treat budget should be non-negative
            expect(adjustment.treatBudget).toBeGreaterThanOrEqual(0)
            
            // If treats are allowed, budget should be positive and reasonable
            if (adjustment.shouldAllowTreats) {
              expect(adjustment.treatBudget).toBeGreaterThan(0)
              expect(adjustment.treatBudget).toBeLessThanOrEqual(50) // Max $50 treat
            }
            
            // If treats not allowed, budget should be 0
            if (!adjustment.shouldAllowTreats) {
              expect(adjustment.treatBudget).toBe(0)
            }
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should return complete budget adjustment structure', () => {
      fc.assert(
        fc.property(
          moodEntryArbitrary,
          (moodEntry) => {
            const adjustment = calculateBudgetAdjustment(moodEntry)
            
            // Verify all required fields are present
            expect(adjustment).toHaveProperty('shouldTightenLimits')
            expect(adjustment).toHaveProperty('shouldAllowTreats')
            expect(adjustment).toHaveProperty('limitMultiplier')
            expect(adjustment).toHaveProperty('treatBudget')
            expect(adjustment).toHaveProperty('reasoning')
            
            // Verify types
            expect(typeof adjustment.shouldTightenLimits).toBe('boolean')
            expect(typeof adjustment.shouldAllowTreats).toBe('boolean')
            expect(typeof adjustment.limitMultiplier).toBe('number')
            expect(typeof adjustment.treatBudget).toBe('number')
            expect(typeof adjustment.reasoning).toBe('string')
            
            // Reasoning should be non-empty
            expect(adjustment.reasoning.length).toBeGreaterThan(0)
          }
        ),
        { numRuns: 100 }
      )
    })

    it('should not both tighten and allow treats simultaneously', () => {
      fc.assert(
        fc.property(
          moodEntryArbitrary,
          (moodEntry) => {
            const adjustment = calculateBudgetAdjustment(moodEntry)
            
            // Should never both tighten limits AND allow treats
            if (adjustment.shouldTightenLimits) {
              expect(adjustment.shouldAllowTreats).toBe(false)
            }
            
            if (adjustment.shouldAllowTreats) {
              expect(adjustment.shouldTightenLimits).toBe(false)
            }
          }
        ),
        { numRuns: 100 }
      )
    })
  })
})
