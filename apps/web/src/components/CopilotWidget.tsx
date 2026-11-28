import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Bot, ExternalLink, Send, Trash2, X } from 'lucide-react';
import { Badge, Button, Spinner } from './uiKit.ts';
import { getAssistantStatus, sendChat } from '../lib/copilotApi.ts';
import {
  MAX_INPUT,
  STORAGE_KEY,
  buildHistory,
  describeAssistantError,
  restoreMessages,
  serializeMessages,
  shipmentIdFromLocation,
  splitCitations,
  suggestionsFor,
} from '../lib/copilotView.ts';
import type { ChatMessage } from '../lib/copilotView.ts';
import { SOURCE_CLASS_LABELS, SOURCE_CLASS_TONES, formatUtc } from '../lib/intelligenceView.ts';

const uid = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `m-${Date.now()}-${Math.random().toString(16).slice(2)}`;

function readSaved(): ChatMessage[] {
  try {
    return restoreMessages(sessionStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

function AnswerBody({ message }: { message: ChatMessage }) {
  const sources = message.sources ?? [];
  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-fg">
      {splitCitations(message.content, sources).map((part, i) =>
        part.type === 'text' ? (
          <span key={i}>{part.text}</span>
        ) : part.source ? (
          <a
            key={i}
            href={part.source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mx-0.5 rounded bg-accent-soft px-1 text-xs font-semibold text-accent hover:underline"
            aria-label={`Source ${part.id.slice(1)}: ${part.source.headline} (opens in a new tab)`}
          >
            {part.id.slice(1)}
          </a>
        ) : null,
      )}
    </p>
  );
}

function SourceList({ message }: { message: ChatMessage }) {
  const sources = message.sources ?? [];
  if (sources.length === 0)
    return <p className="mt-2 text-xs text-muted">No sources were cited for this answer.</p>;
  return (
    <ul className="mt-2 flex flex-col gap-1.5" aria-label="Sources">
      {sources.map((s) => (
        <li key={s.id} className="rounded-lg border border-line p-2 text-xs">
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-start gap-1 font-medium text-fg hover:underline"
          >
            <span className="text-accent">{s.id.slice(1)}.</span>
            <span>{s.headline}</span>
            <ExternalLink size={11} aria-hidden="true" className="mt-0.5 shrink-0 text-muted" />
          </a>
          <p className="mt-1 flex flex-wrap items-center gap-1 text-muted">
            {s.source}
            <Badge tone={SOURCE_CLASS_TONES[s.sourceClass]}>
              {SOURCE_CLASS_LABELS[s.sourceClass]}
            </Badge>
            {formatUtc(s.publishedAt) ?? ''}
          </p>
        </li>
      ))}
    </ul>
  );
}

function UsedLine({ used }: { used: NonNullable<ChatMessage['used']> }) {
  const parts = [
    used.shipment ? 'your shipment' : null,
    used.reports > 0 ? `${used.reports} news ${used.reports === 1 ? 'report' : 'reports'}` : null,
    used.findings > 0 ? `${used.findings} ${used.findings === 1 ? 'finding' : 'findings'}` : null,
    used.oilPrice ? 'oil price' : null,
  ].filter(Boolean);
  return (
    <p className="mt-2 text-[11px] text-muted">
      Based on: {parts.length > 0 ? parts.join(', ') : 'no shipment or news data'}.
      {used.newsIsSnapshot && ' News is a saved snapshot, not a live search.'}
      {!used.newsIsSnapshot && used.newsIsStale && ' News may be out of date.'}
    </p>
  );
}

export default function CopilotWidget() {
  const { pathname, search } = useLocation();
  const shipmentId = shipmentIdFromLocation(pathname, search);
  const reduce = useReducedMotion();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(readSaved);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastQuestion, setLastQuestion] = useState('');
  const [available, setAvailable] = useState<boolean | null>(null);

  const launcher = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);

  // Keep the conversation for this browser tab only.
  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, serializeMessages(messages));
    } catch {
      // Storage can be blocked. The chat still works until the page is closed.
    }
  }, [messages]);

  // First time the panel opens: ask whether the server has the assistant set up.
  useEffect(() => {
    if (!open || available !== null) return;
    getAssistantStatus()
      .then((s) => setAvailable(s.available))
      .catch(() => setAvailable(true)); // unknown: let the user try, errors are explained
  }, [open, available]);

  useEffect(() => {
    if (open) field.current?.focus();
  }, [open]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, loading, error]);

  const close = useCallback(() => {
    setOpen(false);
    launcher.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  const ask = useCallback(
    async (text: string, addUser: boolean) => {
      const question = text.trim();
      if (question === '' || loading) return;
      const history = buildHistory(messages);
      if (addUser) setMessages((m) => [...m, { id: uid(), role: 'user', content: question }]);
      setInput('');
      setError('');
      setLastQuestion(question);
      setLoading(true);
      try {
        const r = await sendChat({ message: question, shipmentId, history });
        setMessages((m) => [
          ...m,
          { id: uid(), role: 'assistant', content: r.answer, sources: r.sources, used: r.used },
        ]);
        setLastQuestion('');
      } catch (err) {
        const code = (err as { code?: string } | null)?.code;
        if (code === 'ASSISTANT_NOT_CONFIGURED') setAvailable(false);
        setError(describeAssistantError(err));
      } finally {
        setLoading(false);
      }
    },
    [loading, messages, shipmentId],
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void ask(input, true);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void ask(input, true);
    }
  };
  const clear = () => {
    setMessages([]);
    setError('');
    setLastQuestion('');
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing saved, nothing to remove.
    }
    field.current?.focus();
  };

  const suggestions = suggestionsFor(shipmentId !== undefined);

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="Chimera Copilot"
            className="fixed inset-0 z-50 flex flex-col bg-surface sm:inset-auto sm:bottom-20 sm:right-4 sm:h-[36rem] sm:max-h-[calc(100vh-6rem)] sm:w-[26rem] sm:rounded-2xl sm:border sm:border-line sm:shadow-pop"
            initial={reduce ? false : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: reduce ? 0 : 0.16 }}
          >
            <header className="flex items-center gap-2 border-b border-line px-4 py-3">
              <Bot size={18} aria-hidden="true" className="text-accent" />
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold leading-tight">Chimera Copilot</h2>
                <p className="truncate text-[11px] text-muted">
                  {shipmentId ? 'Using the shipment you are viewing' : 'General maritime questions'}{' '}
                  · read only
                </p>
              </div>
              <button
                type="button"
                onClick={clear}
                disabled={messages.length === 0 && !error}
                aria-label="Clear conversation"
                title="Clear conversation"
                className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-40"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={close}
                aria-label="Close Copilot"
                className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </header>

            <div
              ref={log}
              role="log"
              aria-live="polite"
              aria-label="Conversation"
              className="flex-1 overflow-y-auto px-4 py-3"
            >
              {available === false && (
                <p role="status" className="mb-3 rounded-lg bg-warn-soft p-3 text-sm text-fg">
                  The assistant is not set up on this server yet. Ask the administrator to add the
                  Gemini key.
                </p>
              )}

              {messages.length === 0 && (
                <div>
                  <p className="text-sm text-fg">
                    Ask about shipping risks, your shipment, its documents or oil prices. I only
                    read and explain. I cannot approve, change or clear anything.
                  </p>
                  <p className="mt-2 rounded-lg bg-warn-soft p-2 text-xs text-fg">
                    Privacy: your question and a short summary of the shipment are sent to
                    Google&apos;s Gemini API on its free tier. Google may let people read it. Do not
                    use real confidential data.
                  </p>
                  {shipmentId === undefined && (
                    <p className="mt-2 text-xs text-muted">
                      Open a shipment to ask questions about its route and documents.
                    </p>
                  )}
                  <ul className="mt-3 flex flex-col gap-2" aria-label="Suggested questions">
                    {suggestions.map((s) => (
                      <li key={s.text}>
                        <button
                          type="button"
                          onClick={() => void ask(s.text, true)}
                          disabled={loading || available === false}
                          className="w-full rounded-lg border border-line px-3 py-2 text-left text-sm text-fg hover:bg-surface-2 disabled:opacity-50"
                        >
                          {s.text}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <ul className="flex flex-col gap-3">
                {messages.map((m) => (
                  <li key={m.id} className={m.role === 'user' ? 'flex justify-end' : ''}>
                    {m.role === 'user' ? (
                      <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-brand px-3 py-2 text-sm text-brand-fg">
                        {m.content}
                      </p>
                    ) : (
                      <div className="max-w-full rounded-2xl rounded-bl-sm bg-surface-2 px-3 py-2">
                        <span className="sr-only">Copilot says:</span>
                        <AnswerBody message={m} />
                        <SourceList message={m} />
                        {m.used && <UsedLine used={m.used} />}
                      </div>
                    )}
                  </li>
                ))}
              </ul>

              {loading && (
                <div className="mt-3" aria-busy="true">
                  <Spinner label="Thinking" />
                </div>
              )}
              {error && (
                <div role="alert" className="mt-3 rounded-lg bg-danger-soft p-3 text-sm text-fg">
                  <p>{error}</p>
                  {lastQuestion && available !== false && (
                    <Button
                      variant="secondary"
                      className="mt-2"
                      onClick={() => void ask(lastQuestion, false)}
                      disabled={loading}
                    >
                      Try again
                    </Button>
                  )}
                </div>
              )}
            </div>

            <form onSubmit={submit} className="border-t border-line p-3">
              <label htmlFor="copilot-input" className="sr-only">
                Ask Chimera Copilot
              </label>
              <div className="flex items-end gap-2">
                <textarea
                  id="copilot-input"
                  ref={field}
                  value={input}
                  maxLength={MAX_INPUT}
                  rows={2}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder="Ask a question (Enter to send)"
                  className="min-h-[2.75rem] flex-1 resize-none rounded-lg border border-line bg-surface px-3 py-2 text-sm text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                />
                <Button
                  type="submit"
                  disabled={loading || input.trim() === '' || available === false}
                  aria-label="Send question"
                >
                  <Send size={16} aria-hidden="true" />
                </Button>
              </div>
              <p className="mt-2 text-[11px] text-muted">
                It can be wrong. Check the sources and decide yourself. News is found by search and
                is not real-time or official unless marked so.
              </p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        ref={launcher}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-label={open ? 'Close Chimera Copilot' : 'Open Chimera Copilot'}
        className={`fixed bottom-4 right-4 z-40 flex h-12 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-brand-fg shadow-pop transition-transform hover:scale-[1.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${open ? 'max-sm:hidden' : ''}`}
      >
        <Bot size={18} aria-hidden="true" />
        <span className="hidden sm:inline">Copilot</span>
      </button>
    </>
  );
}
