/**
 * onTransactionAdded Hook
 * 
 * Triggered when a new transaction is added to analyze emotional context
 * and assign emotion tags based on recent mood data.
 * 
 * Requirements: 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8
 */

import { openai, supabase, withErrorHandling, getDaysAgo } from '../agentClient';

export interface TransactionData {
  id: string;
  amount: number;
  category?: string;
  note?: string;
  created_at: string;
}

export interface AIEmotionAnalysis {
  emotion_tag: 'emotional-spending' | 'risk' | 'neutral';
  insight: string;
  confidence: number;
}

/**
 * Analyze a transaction for emotional context and assign emotion tags
 * 
 * @param userId - The user ID
 * @param transactionData - The transaction data
 */
export async function onTransactionAdded(
  userId: string,
  transactionData: TransactionData
): Promise<void> {
  return withErrorHandling(
    async () => {
      // Step 1: Retrieve recent mood entries (last 3 days)
      const threeDaysAgo = getDaysAgo(3);
      const { data: recentMoods, error: moodError } = await supabase
        .from('mood_entries')
        .select('*')
        .eq('user_id', userId)
        .gte('created_at', threeDaysAgo)
        .order('created_at', { ascending: false });

      if (moodError) {
        console.error('Error fetching recent moods:', moodError);
        // Continue with empty mood context
      }

      // Step 2: Prepare AI prompt for emotional context analysis
      const prompt = buildEmotionAnalysisPrompt(transactionData, recentMoods || []);

      // Step 3: Call OpenAI for analysis
      const aiResponse = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are BudgetBuddy\'s transaction analyzer. Determine if this purchase was influenced by emotions based on recent mood data. Respond with valid JSON only.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        response_format: { type: 'json_object' },
      });

      // Step 4: Parse AI response
      const aiContent = aiResponse.choices[0]?.message?.content;
      if (!aiContent) {
        throw new Error('No response from AI');
      }

      const analysis: AIEmotionAnalysis = JSON.parse(aiContent);

      // Step 5: Validate emotion tag
      const validTags: Array<'emotional-spending' | 'risk' | 'neutral'> = [
        'emotional-spending',
        'risk',
        'neutral',
      ];
      if (!validTags.includes(analysis.emotion_tag)) {
        console.warn(`Invalid emotion tag: ${analysis.emotion_tag}, defaulting to neutral`);
        analysis.emotion_tag = 'neutral';
      }

      // Step 6: Update transaction with emotion tag
      const { error: updateError } = await supabase
        .from('transactions')
        .update({ emotion_tag: analysis.emotion_tag })
        .eq('id', transactionData.id);

      if (updateError) {
        console.error('Error updating transaction:', updateError);
        throw updateError;
      }

      // Step 7: Save insight to database
      const { error: insightError } = await supabase
        .from('insights')
        .insert({
          user_id: userId,
          insight_json: {
            title: 'Transaction Emotional Analysis',
            summary: analysis.insight,
            nudge: generateNudge(analysis.emotion_tag),
            changes: [],
          },
        });

      if (insightError) {
        console.error('Error saving insight:', insightError);
        // Don't throw - insight is secondary to tag assignment
      }

      console.log(`Transaction ${transactionData.id} tagged as: ${analysis.emotion_tag}`);
    },
    {
      component: 'onTransactionAdded',
      userId,
      operation: 'analyze_transaction_emotion',
    }
  );
}

/**
 * Build the AI prompt for emotion analysis
 */
function buildEmotionAnalysisPrompt(
  transaction: TransactionData,
  recentMoods: any[]
): string {
  const moodContext = recentMoods.length > 0
    ? recentMoods.map(m => `${m.mood_label} (score: ${m.mood_score}) - ${m.note || 'no note'}`).join('\n')
    : 'No recent mood data available';

  return `
Transaction:
- Amount: $${transaction.amount.toFixed(2)}
- Category: ${transaction.category || 'uncategorized'}
- Note: ${transaction.note || 'no note'}

Recent Moods (last 3 days):
${moodContext}

Analyze this transaction and determine:
1. Was this purchase influenced by emotions?
2. What is the risk level of this being impulse spending?
3. Provide a brief insight (1-2 sentences)

Respond with JSON in this exact format:
{
  "emotion_tag": "emotional-spending" | "risk" | "neutral",
  "insight": "Brief explanation (1-2 sentences)",
  "confidence": 0.0-1.0
}

Guidelines:
- Use "emotional-spending" for purchases clearly driven by emotional states
- Use "risk" for high-risk impulse spending patterns
- Use "neutral" for normal, rational purchases or when confidence is low
- Confidence > 0.7 suggests strong emotional influence
- Confidence < 0.3 suggests neutral spending
`;
}

/**
 * Generate a nudge message based on emotion tag
 */
function generateNudge(emotionTag: 'emotional-spending' | 'risk' | 'neutral'): string {
  switch (emotionTag) {
    case 'emotional-spending':
      return 'This purchase may have been influenced by your emotions. Consider if it aligns with your financial goals.';
    case 'risk':
      return 'Warning: This spending pattern suggests impulse behavior. Take a moment to reflect before your next purchase.';
    case 'neutral':
      return 'This appears to be a planned purchase. Keep up the mindful spending!';
    default:
      return '';
  }
}
