import { onMoodLogged } from './hooks/onMoodLogged';
import { onTransactionAdded } from './hooks/onTransactionAdded';
import { weeklySummary } from './hooks/weeklySummary';

export type HookType = 'mood_logged' | 'transaction_added' | 'weekly_summary';

export interface HookPayload {
  type: HookType;
  userId: string;
  data: any;
}

export async function runHook(payload: HookPayload) {
  console.log(`[AgentRunner] Running hook: ${payload.type}`);

  try {
    switch (payload.type) {
      case 'mood_logged':
        return await onMoodLogged(payload.userId, payload.data);
      
      case 'transaction_added':
        return await onTransactionAdded(payload.userId, payload.data);
      
      case 'weekly_summary':
        return await weeklySummary(payload.userId);
      
      default:
        throw new Error(`Unknown hook type: ${payload.type}`);
    }
  } catch (error) {
    console.error(`[AgentRunner] Hook ${payload.type} failed:`, error);
    throw error;
  }
}
