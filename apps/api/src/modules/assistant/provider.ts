// Text generation for the Copilot. A separate, small client next to the extraction provider
// (src/ai/geminiProvider.js), which this file never touches: extraction keeps its own strict JSON
// path. No tools are declared, so the model can only return text.

export type AssistantErrorKind =
  'timeout' | 'rate_limited' | 'upstream' | 'bad_output' | 'auth' | 'blocked';

export class AssistantError extends Error {
  kind: AssistantErrorKind;
  constructor(kind: AssistantErrorKind, message: string) {
    super(message);
    this.name = 'AssistantError';
    this.kind = kind;
  }
}

export interface GenerateInput {
  system: string;
  user: string;
  maxOutputTokens: number;
  temperature: number;
}

export interface AssistantProvider {
  readonly model: string;
  generateText(input: GenerateInput): Promise<{ text: string; model: string }>;
}

export interface PostResponseLike {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}
export type PostFetch = (
  url: string,
  init: { method: 'POST'; headers: Record<string, string>; body: string; signal: AbortSignal },
) => Promise<PostResponseLike>;

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

/** Builds the Gemini request. Pure: the key is added later, as a header, and never logged. */
export function buildGenerateRequest(model: string, input: GenerateInput) {
  return {
    url: `${BASE_URL}/${encodeURIComponent(model)}:generateContent`,
    body: {
      system_instruction: { parts: [{ text: input.system }] },
      contents: [{ role: 'user', parts: [{ text: input.user }] }],
      generationConfig: { temperature: input.temperature, maxOutputTokens: input.maxOutputTokens },
    },
  };
}

/** Plain text of a Gemini answer, or an AssistantError. Anything odd is rejected. */
export function parseGenerateResponse(body: unknown): string {
  const b = body as {
    promptFeedback?: { blockReason?: unknown };
    candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: unknown }> } }>;
  } | null;
  if (b?.promptFeedback?.blockReason)
    throw new AssistantError('blocked', 'The AI service declined this question');
  const candidate = b?.candidates?.[0];
  if (candidate?.finishReason === 'SAFETY' || candidate?.finishReason === 'RECITATION') {
    throw new AssistantError('blocked', 'The AI service declined this question');
  }
  const text = (candidate?.content?.parts ?? [])
    .map((p) => (typeof p.text === 'string' ? p.text : ''))
    .join('')
    .trim();
  if (text === '') throw new AssistantError('bad_output', 'The AI service returned no answer');
  return text;
}

export function createGeminiAssistantProvider(opts: {
  apiKey: string;
  model: string;
  fetchImpl?: PostFetch;
  timeoutMs?: number;
}): AssistantProvider {
  const { apiKey, model } = opts;
  const timeoutMs = opts.timeoutMs ?? 25_000;
  const doFetch: PostFetch = opts.fetchImpl ?? ((url, init) => fetch(url, init));
  return {
    model,
    async generateText(input) {
      const request = buildGenerateRequest(model, input);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        let res: PostResponseLike;
        try {
          res = await doFetch(request.url, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
            body: JSON.stringify(request.body),
            signal: controller.signal,
          });
        } catch (err) {
          if (
            controller.signal.aborted ||
            (err as { name?: string } | null)?.name === 'AbortError'
          ) {
            throw new AssistantError('timeout', 'The AI service did not answer in time');
          }
          throw new AssistantError('upstream', 'The AI service could not be reached');
        }
        if (res.status === 429) throw new AssistantError('rate_limited', 'The AI service is busy');
        if (res.status === 401 || res.status === 403)
          throw new AssistantError('auth', 'The AI service rejected our credentials');
        if (!res.ok)
          throw new AssistantError('upstream', `The AI service answered with status ${res.status}`);
        let json: unknown;
        try {
          json = await res.json();
        } catch {
          throw new AssistantError('bad_output', 'The AI service returned an unreadable answer');
        }
        return { text: parseGenerateResponse(json), model };
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
