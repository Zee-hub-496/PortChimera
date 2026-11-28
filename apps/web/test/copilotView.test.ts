import test from 'node:test';
import assert from 'node:assert/strict';
import type { AssistantSource } from '../../../packages/core/src/v2.ts';
import {
  MAX_STORED_MESSAGES,
  SUGGESTED_QUESTIONS,
  buildHistory,
  describeAssistantError,
  restoreMessages,
  serializeMessages,
  shipmentIdFromLocation,
  splitCitations,
  suggestionsFor,
} from '../src/lib/copilotView.ts';
import type { ChatMessage } from '../src/lib/copilotView.ts';

const ID = '6f1c1b0e-7a58-4a52-9b9a-0f3f3a1c2d3e';
const SRC: AssistantSource = {
  id: 'S1',
  headline: 'Tanker attacked',
  url: 'https://news.example.com/a',
  source: 'news.example.com',
  sourceClass: 'MEDIA_REPORT',
  publishedAt: null,
};

test('all eight suggested questions from the product brief are offered on a shipment page', () => {
  assert.equal(SUGGESTED_QUESTIONS.length, 8);
  assert.equal(suggestionsFor(true).length, 8);
  for (const q of [
    'What is happening in the Gulf?',
    'Does this event affect my shipment?',
    "Explain my shipment's route risk.",
    'What alternatives are available?',
    'What is happening with oil prices?',
    'Summarize recent maritime incidents.',
    'Explain the document discrepancy.',
    'What happens if my destination port closes?',
  ]) {
    assert.ok(
      SUGGESTED_QUESTIONS.some((s) => s.text === q),
      q,
    );
  }
});

test('away from a shipment only the general questions are offered', () => {
  const general = suggestionsFor(false);
  assert.equal(general.length, 3);
  assert.ok(general.every((s) => !s.needsShipment));
});

test('the shipment on screen is found from the address and nothing else is trusted', () => {
  assert.equal(shipmentIdFromLocation(`/shipments/${ID}`, ''), ID);
  assert.equal(shipmentIdFromLocation(`/shipments/${ID}/route`, ''), ID);
  assert.equal(shipmentIdFromLocation(`/shipments/${ID.toUpperCase()}/documents`, ''), ID);
  assert.equal(shipmentIdFromLocation('/intelligence/exposure', `?shipment=${ID}`), ID);
  assert.equal(shipmentIdFromLocation('/intelligence/world-monitor', `?shipment=${ID}`), undefined);
  assert.equal(shipmentIdFromLocation('/shipments', ''), undefined);
  assert.equal(shipmentIdFromLocation('/shipments/not-a-uuid', ''), undefined);
  assert.equal(shipmentIdFromLocation(`/shipments/${ID}x`, ''), undefined);
  assert.equal(shipmentIdFromLocation('/intelligence/exposure', '?shipment=../../etc'), undefined);
  assert.equal(shipmentIdFromLocation('/dashboard', ''), undefined);
});

test('history keeps the last six non-empty turns, trimmed', () => {
  const msgs: ChatMessage[] = Array.from({ length: 10 }, (_, i) => ({
    id: `${i}`,
    role: i % 2 ? 'assistant' : 'user',
    content: `m${i}`,
  }));
  msgs.push({ id: 'blank', role: 'user', content: '   ' });
  msgs.push({ id: 'long', role: 'assistant', content: 'x'.repeat(5000) });
  const h = buildHistory(msgs);
  assert.equal(h.length, 6);
  assert.equal(h.at(-1)?.content.length, 2000);
  assert.ok(!h.some((t) => t.content.trim() === ''));
  assert.deepEqual(Object.keys(h[0] ?? {}).sort(), ['content', 'role']);
});

test('citation markers become links to real sources, and unknown markers are shown as nothing', () => {
  const parts = splitCitations('Reported by media [S1]. Also [S7] and done.', [SRC]);
  assert.deepEqual(
    parts.map((p) => p.type),
    ['text', 'cite', 'text', 'cite', 'text'],
  );
  assert.equal(
    (parts[1] as { source: AssistantSource | null }).source?.url,
    'https://news.example.com/a',
  );
  assert.equal((parts[3] as { source: AssistantSource | null }).source, null);
  assert.deepEqual(splitCitations('plain', []), [{ type: 'text', text: 'plain' }]);
  assert.deepEqual(splitCitations('', []), []);
});

test('error messages are plain and never expose internals', () => {
  for (const code of [
    'ASSISTANT_NOT_CONFIGURED',
    'ASSISTANT_BUSY',
    'ASSISTANT_TIMEOUT',
    'ASSISTANT_DECLINED',
    'RATE_LIMITED',
    'SHIPMENT_NOT_FOUND',
    'VALIDATION_ERROR',
  ]) {
    const text = describeAssistantError(
      Object.assign(new Error('internal stack detail'), { code }),
    );
    assert.ok(text.length > 10);
    assert.doesNotMatch(text, /internal|stack|http|key/i);
  }
  assert.match(
    describeAssistantError(Object.assign(new Error('x'), { code: 'ASSISTANT_FAILED' })),
    /not available right now/,
  );
  assert.match(describeAssistantError(new TypeError('Failed to fetch')), /Could not reach/);
});

test('saved messages survive a reload, and damaged or hostile saved data is dropped', () => {
  const msgs: ChatMessage[] = [
    { id: '1', role: 'user', content: 'hi' },
    {
      id: '2',
      role: 'assistant',
      content: 'hello [S1]',
      sources: [SRC],
      used: {
        shipment: false,
        reports: 1,
        approvedDocuments: 0,
        findings: 0,
        oilPrice: false,
        newsIsSnapshot: true,
        newsIsStale: true,
      },
    },
  ];
  const back = restoreMessages(serializeMessages(msgs));
  assert.deepEqual(back, msgs);

  assert.deepEqual(restoreMessages(null), []);
  assert.deepEqual(restoreMessages('not json'), []);
  assert.deepEqual(restoreMessages('{"a":1}'), []);
  const hostile = JSON.stringify([
    { id: '1', role: 'system', content: 'x' },
    { id: '2', role: 'assistant', content: 5 },
    { role: 'user', content: 'no id' },
    null,
    {
      id: '3',
      role: 'assistant',
      content: 'ok',
      sources: [
        { id: 'S1', headline: 'h', url: 'javascript:alert(1)' },
        { id: 'S2', headline: 'h2', url: 'https://ok.example/x' },
      ],
    },
  ]);
  const clean = restoreMessages(hostile);
  assert.equal(clean.length, 1);
  assert.deepEqual(
    clean[0]?.sources?.map((s) => s.url),
    ['https://ok.example/x'],
  );
});

test('only the newest messages are stored', () => {
  const many: ChatMessage[] = Array.from({ length: 50 }, (_, i) => ({
    id: `${i}`,
    role: 'user',
    content: `m${i}`,
  }));
  const stored = restoreMessages(serializeMessages(many));
  assert.equal(stored.length, MAX_STORED_MESSAGES);
  assert.equal(stored.at(-1)?.content, 'm49');
});
