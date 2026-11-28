import type { AssistantChatResponse } from '@portchimera/core/v2';
import { apiGet, apiPost } from './api.js';

export interface ChatRequest {
  message: string;
  shipmentId?: string | undefined;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export function getAssistantStatus(): Promise<{ available: boolean; readOnly: true }> {
  return apiGet('/api/assistant/status') as Promise<{ available: boolean; readOnly: true }>;
}

export function sendChat(req: ChatRequest): Promise<AssistantChatResponse> {
  const body: Record<string, unknown> = { message: req.message, history: req.history };
  if (req.shipmentId !== undefined) body.shipmentId = req.shipmentId;
  return apiPost('/api/assistant/chat', body) as Promise<AssistantChatResponse>;
}
