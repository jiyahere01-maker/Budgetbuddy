/**
 * High-risk mood detection and intervention logic
 * Flags users with mood score > 7 and provides cooldown suggestions
 */

import { MoodEntry } from '@/types'

export type RiskLevel = 'low' | 'moderate' | 'high'

export type RiskAssessment = {
  isHighRisk: boolean
  riskLevel: RiskLevel
  shouldSuggestCooldown: boolean
  cooldownHours: number
  alternativeActivities: string[]
}

/**
 * Determines if a mood score indicates high risk for impulse spending
 * @param moodScore - Mood score from 0-10
 * @returns true if mood score > 7 (high risk)
 */
export function isHighRiskMood(moodScore: number): boolean {
  return moodScore > 7
}

/**
 * Categorizes risk level based on mood score
 * @param moodScore - Mood score from 0-10
 * @returns Risk level: low (0-3), moderate (4-6), high (7-10)
 */
export function getRiskLevel(moodScore: number): RiskLevel {
  if (moodScore <= 3) return 'low'
  if (moodScore <= 6) return 'moderate'
  return 'high'
}

/**
 * Generates alternative activities based on mood label
 * @param moodLabel - Classified mood label
 * @returns Array of suggested alternative activities
 */
export function getAlternativeActivities(moodLabel: string): string[] {
  const moodLower = moodLabel.toLowerCase()
  
  // Activity suggestions based on emotional state
  const activityMap: Record<string, string[]> = {
    stress: [
      'Take a 10-minute walk outside',
      'Practice deep breathing for 5 minutes',
      'Listen to calming music',
      'Write down what\'s stressing you',
      'Do a quick stretching routine'
    ],
    anxious: [
      'Try a guided meditation',
      'Call a friend or family member',
      'Do a grounding exercise (5-4-3-2-1 technique)',
      'Organize a small space in your home',
      'Practice progressive muscle relaxation'
    ],
    boredom: [
      'Read a chapter of a book',
      'Try a free online tutorial or course',
      'Organize your digital files',
      'Start a creative project with materials you have',
      'Explore a new podcast'
    ],
    excitement: [
      'Channel energy into exercise or movement',
      'Plan a future goal or project',
      'Create a vision board with free materials',
      'Write about what excites you',
      'Share your excitement with someone'
    ],
    impulsive: [
      'Wait 24 hours before making any purchase',
      'Make a list of pros and cons',
      'Check if you already own something similar',
      'Calculate how many work hours it costs',
      'Ask yourself if you\'d still want it next week'
    ],
    loneliness: [
      'Reach out to a friend via text or call',
      'Join a free online community',
      'Volunteer for a local cause',
      'Visit a public space like a library or park',
      'Write a letter to someone you care about'
    ],
    sad: [
      'Allow yourself to feel the emotion',
      'Journal about your feelings',
      'Watch a comforting movie you already own',
      'Do something kind for yourself (free)',
      'Connect with nature, even briefly'
    ]
  }
  
  // Return activities for the specific mood, or general activities if not found
  if (activityMap[moodLower]) {
    return activityMap[moodLower]
  }
  
  // Default activities for any high-risk mood
  return [
    'Take a 15-minute break before deciding',
    'Drink a glass of water and reassess',
    'Talk to someone about how you\'re feeling',
    'Write down why you want to make this purchase',
    'Check your budget and financial goals'
  ]
}

/**
 * Assesses risk and provides intervention recommendations
 * @param moodEntry - User's mood entry with score and label
 * @returns Risk assessment with cooldown and activity suggestions
 */
export function assessRisk(moodEntry: MoodEntry): RiskAssessment {
  const { mood_score, mood_label } = moodEntry
  
  const riskLevel = getRiskLevel(mood_score)
  const isHighRisk = isHighRiskMood(mood_score)
  
  // Suggest cooldown for high-risk moods
  const shouldSuggestCooldown = isHighRisk
  const cooldownHours = isHighRisk ? 24 : 0
  
  // Get alternative activities
  const alternativeActivities = isHighRisk 
    ? getAlternativeActivities(mood_label)
    : []
  
  return {
    isHighRisk,
    riskLevel,
    shouldSuggestCooldown,
    cooldownHours,
    alternativeActivities
  }
}

/**
 * Generates a cooldown message for high-risk users
 * @param assessment - Risk assessment result
 * @returns Formatted cooldown message
 */
export function getCooldownMessage(assessment: RiskAssessment): string {
  if (!assessment.shouldSuggestCooldown) {
    return ''
  }
  
  const activities = assessment.alternativeActivities.slice(0, 3).join(', ')
  
  return `We've noticed you might be at higher risk for impulse spending right now. ` +
    `Consider waiting ${assessment.cooldownHours} hours before making this purchase. ` +
    `In the meantime, try: ${activities}.`
}

/**
 * Budget adjustment recommendation based on mood state
 */
export type BudgetAdjustment = {
  shouldTightenLimits: boolean
  shouldAllowTreats: boolean
  limitMultiplier: number // Multiplier for spending limits (< 1 = tighter, > 1 = looser)
  treatBudget: number // Additional budget for treats in dollars
  reasoning: string
}

/**
 * Determines if a mood label indicates stress or anxiety
 * @param moodLabel - Classified mood label
 * @returns true if mood is stressed or anxious
 */
export function isStressedOrAnxious(moodLabel: string): boolean {
  const moodLower = moodLabel.toLowerCase()
  return moodLower === 'stress' || moodLower === 'anxious'
}

/**
 * Determines if a mood label indicates happiness or motivation
 * @param moodLabel - Classified mood label
 * @returns true if mood is happy or motivated
 */
export function isHappyOrMotivated(moodLabel: string): boolean {
  const moodLower = moodLabel.toLowerCase()
  return moodLower === 'happy' || moodLower === 'motivated'
}

/**
 * Calculates adaptive budget adjustments based on mood state
 * @param moodEntry - User's mood entry with score and label
 * @returns Budget adjustment recommendations
 */
export function calculateBudgetAdjustment(moodEntry: MoodEntry): BudgetAdjustment {
  const { mood_label, mood_score } = moodEntry
  
  // Default: no adjustments
  let shouldTightenLimits = false
  let shouldAllowTreats = false
  let limitMultiplier = 1.0
  let treatBudget = 0
  let reasoning = 'Normal spending limits apply'
  
  // Tighten limits for stressed or anxious moods
  if (isStressedOrAnxious(mood_label)) {
    shouldTightenLimits = true
    shouldAllowTreats = false
    
    // More stressed = tighter limits
    // Score 0-3: 0.9x (10% reduction)
    // Score 4-6: 0.8x (20% reduction)
    // Score 7-10: 0.7x (30% reduction)
    if (mood_score <= 3) {
      limitMultiplier = 0.9
    } else if (mood_score <= 6) {
      limitMultiplier = 0.8
    } else {
      limitMultiplier = 0.7
    }
    
    reasoning = `Spending limits tightened to ${Math.round(limitMultiplier * 100)}% due to ${mood_label} mood. Focus on essential purchases only.`
  }
  // Allow treats for happy or motivated moods (but only if not high-risk)
  else if (isHappyOrMotivated(mood_label) && mood_score <= 7) {
    shouldTightenLimits = false
    shouldAllowTreats = true
    limitMultiplier = 1.0
    
    // Treat budget based on mood score (lower score = more stable = higher treat budget)
    // Score 0-3: $25 treat budget
    // Score 4-6: $15 treat budget
    // Score 7: $10 treat budget (boundary case)
    if (mood_score <= 3) {
      treatBudget = 25
    } else if (mood_score <= 6) {
      treatBudget = 15
    } else {
      treatBudget = 10
    }
    
    reasoning = `You're in a ${mood_label} mood! You can treat yourself to something small (up to $${treatBudget}).`
  }
  // High-risk moods: tighten limits regardless of label
  else if (mood_score > 7) {
    shouldTightenLimits = true
    shouldAllowTreats = false
    limitMultiplier = 0.7
    reasoning = `High impulse-spending risk detected. Spending limits reduced to ${Math.round(limitMultiplier * 100)}% to protect your budget.`
  }
  
  return {
    shouldTightenLimits,
    shouldAllowTreats,
    limitMultiplier,
    treatBudget,
    reasoning
  }
}

/**
 * Applies budget adjustment to a spending limit
 * @param baseLimit - Original spending limit
 * @param adjustment - Budget adjustment to apply
 * @returns Adjusted spending limit
 */
export function applyBudgetAdjustment(baseLimit: number, adjustment: BudgetAdjustment): number {
  if (adjustment.shouldTightenLimits) {
    return baseLimit * adjustment.limitMultiplier
  }
  
  if (adjustment.shouldAllowTreats) {
    return baseLimit + adjustment.treatBudget
  }
  
  return baseLimit
}

/**
 * Checks if a transaction amount is within adjusted budget
 * @param amount - Transaction amount
 * @param baseLimit - Base spending limit
 * @param adjustment - Budget adjustment
 * @returns true if transaction is within adjusted budget
 */
export function isWithinAdjustedBudget(
  amount: number, 
  baseLimit: number, 
  adjustment: BudgetAdjustment
): boolean {
  const adjustedLimit = applyBudgetAdjustment(baseLimit, adjustment)
  return amount <= adjustedLimit
}
