// Pure helpers for Chimera Copilot. No React and no fetch, so node:test can run them.
import type { AssistantChatResponse, AssistantSource } from '@portchimera/core/v2';

export const MAX_INPUT = 1000;
export const MAX_STORED_MESSAGES = 20;
export const STORAGE_KEY = 'portchimera-copilot-session';
const HISTORY_TURNS = 6;

export interface ChatMessage {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly content: string;
  readonly sources?: readonly AssistantSource[];
  readonly used?: AssistantChatResponse['used'];
}

export interface Suggestion {
  readonly text: string;
  /** Needs a shipment on screen to be answered from real shipment data. */
  readonly needsShipment: boolean;
}

export const SUGGESTED_QUESTIONS: readonly Suggestion[] = [
  { text: 'What is happening in the Gulf?', needsShipment: false },
  { text: 'Does this event affect my shipment?', needsShipment: true },
  { text: "Explain my shipment's route risk.", needsShipment: true },
  { text: 'What alternatives are available?', needsShipment: true },
  { text: 'What is happening with oil prices?', needsShipment: false },
  { text: 'Summarize recent maritime incidents.', needsShipment: false },
  { text: 'Explain the document discrepancy.', needsShipment: true },
  { text: 'What happens if my destination port closes?', needsShipment: true },
];

/** The questions to offer: all of them on a shipment page, only the general ones elsewhere. */
export function suggestionsFor(hasShipment: boolean): Suggestion[] {
  return SUGGESTED_QUESTIONS.filter((s) => hasShipment || !s.needsShipment);
}

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

/** The shipment the user is looking at: /shipments/:id/... or /intelligence/exposure?shipment=:id. */
export function shipmentIdFromLocation(pathname: string, search: string): string | undefined {
  const fromPath = /^\/shipments\/([^/]+)/.exec(pathname)?.[1];
  if (fromPath !== undefined && UUID.test(fromPath) && fromPath.length === 36)
    return fromPath.toLowerCase();
  if (pathname.startsWith('/intelligence/exposure')) {
    const q = new URLSearchParams(search).get('shipment');
    if (q !== null && q.length === 36 && UUID.test(q)) return q.toLowerCase();
  }
  return undefined;
}

/** The last few turns, trimmed to the server's limits. Error and empty messages are left out. */
export function buildHistory(
  messages: readonly ChatMessage[],
): Array<{ role: 'user' | 'assistant'; content: string }> {
  return messages
    .filter((m) => m.content.trim() !== '')
    .slice(-HISTORY_TURNS)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 2000) }));
}

export type AnswerPart =
  | { readonly type: 'text'; readonly text: string }
  | { readonly type: 'cite'; readonly id: string; readonly source: AssistantSource | null };

/** Splits an answer at [S1]-style markers so each can be shown as a link to a real source. */
export function splitCitations(text: string, sources: readonly AssistantSource[]): AnswerPart[] {
  const parts: AnswerPart[] = [];
  let last = 0;
  for (const m of text.matchAll(/\[S(\d{1,2})\]/g)) {
    const at = m.index ?? 0;
    if (at > last) parts.push({ type: 'text', text: text.slice(last, at) });
    const id = `S${m[1]}`;
    parts.push({ type: 'cite', id, source: sources.find((s) => s.id === id) ?? null });
    last = at + m[0].length;
  }
  if (last < text.length) parts.push({ type: 'text', text: text.slice(last) });
  return parts;
}

/** Friendly text for an error thrown by the API client. */
export function describeAssistantError(err: unknown): string {
  const code = (err as { code?: string } | null)?.code;
  switch (code) {
    case 'ASSISTANT_NOT_CONFIGURED':
      return 'The assistant is not set up on this server yet.';
    case 'ASSISTANT_BUSY':
      return 'The assistant is busy right now. Try again in a minute.';
    case 'ASSISTANT_TIMEOUT':
      return 'The assistant took too long to answer. Try again.';
    case 'ASSISTANT_DECLINED':
      return 'The assistant could not answer that question. Try asking it differently.';
    case 'RATE_LIMITED':
      return 'You are asking too fast. Wait a minute and try again.';
    case 'SHIPMENT_NOT_FOUND':
      return 'That shipment could not be found.';
    case 'VALIDATION_ERROR':
      return 'That question could not be sent. Check its length and try again.';
    default:
      return err instanceof Error && err.message !== '' && code !== undefined
        ? 'The assistant is not available right now. Try again later.'
        : 'Could not reach the assistant. Check your connection and try again.';
  }
}

export function serializeMessages(messages: readonly ChatMessage[]): string {
  return JSON.stringify(messages.slice(-MAX_STORED_MESSAGES));
}

/** Reads messages saved for this browser tab. Anything unexpected is dropped, never trusted. */
export function restoreMessages(raw: string | null): ChatMessage[] {
  if (raw === null) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const out: ChatMessage[] = [];
  for (const item of data.slice(-MAX_STORED_MESSAGES)) {
    const m = item as Partial<ChatMessage> | null;
    if (m === null || typeof m !== 'object') continue;
    if (
      (m.role !== 'user' && m.role !== 'assistant') ||
      typeof m.content !== 'string' ||
      typeof m.id !== 'string'
    )
      continue;
    const sources = Array.isArray(m.sources)
      ? m.sources.filter(
          (s): s is AssistantSource =>
            typeof s?.id === 'string' &&
            typeof s.headline === 'string' &&
            typeof s.url === 'string' &&
            /^https?:\/\//.test(s.url),
        )
      : undefined;
    out.push({
      id: m.id.slice(0, 60),
      role: m.role,
      content: m.content.slice(0, 4000),
      ...(sources && sources.length > 0 ? { sources } : {}),
      ...(m.used !== undefined && typeof m.used === 'object' && m.used !== null
        ? { used: m.used }
        : {}),
    });
  }
  return out;
}
