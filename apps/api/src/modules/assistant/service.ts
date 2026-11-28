import { cleanText } from '@portchimera/core/v2';
import type { DisruptionEvent, EnergyPayload, ExposureResponse } from '@portchimera/core/v2';
import { AppError } from '../../middleware/errorHandler.js';
import { getShipment } from '../shipments/service.js';
import type { EnergyService } from '../intelligence/energyService.ts';
import type { ExposureService } from '../intelligence/exposureService.ts';
import type { NewsService } from '../intelligence/newsService.ts';
import {
  CONTEXT_NOTE,
  MAX_EVENTS,
  energyFacts,
  exposureFacts,
  selectEvents,
  toDocumentFacts,
  toFindingFacts,
  toSource,
} from './context.ts';
import type { AssistantContext, SourceRef } from './context.ts';
import {
  SYSTEM_PROMPT,
  buildUserPrompt,
  citedNumbers,
  cleanAnswer,
  normalizeCitations,
} from './prompt.ts';
import type { ConversationTurn } from './prompt.ts';
import { AssistantError } from './provider.ts';
import type { AssistantProvider } from './provider.ts';

export const ASSISTANT_NOTICE =
  'Chimera Copilot only reads and explains. It cannot approve, resolve, change or clear anything. It can be wrong: check the sources, and decide yourself.';

export interface ChatInput {
  message: string;
  shipmentId?: string | undefined;
  history: readonly ConversationTurn[];
}

export interface ChatResult {
  answer: string;
  /** Only the sources the answer cites, with links the SERVER took from its own data. */
  sources: SourceRef[];
  used: {
    shipment: boolean;
    reports: number;
    approvedDocuments: number;
    findings: number;
    oilPrice: boolean;
    newsIsSnapshot: boolean;
    newsIsStale: boolean;
  };
  model: string;
  readOnly: true;
  notice: string;
}

export interface AssistantService {
  isAvailable(): boolean;
  chat(db: any, userId: string, input: ChatInput): Promise<ChatResult>;
}

export interface AssistantDeps {
  provider: AssistantProvider | null;
  news: NewsService;
  energy: EnergyService;
  exposure: ExposureService;
  logger?: { warn(...a: unknown[]): void };
  now?: () => Date;
}

/** Documents a person approved, read through the caller's own database client. Read only. */
async function loadApprovedDocuments(db: any, shipmentId: string) {
  const { data: docs, error } = await db
    .from('documents')
    .select('id, document_type')
    .eq('shipment_id', shipmentId)
    .order('created_at', { ascending: false });
  if (error)
    throw new AppError(500, 'ASSISTANT_CONTEXT_FAILED', 'Could not load the shipment documents');
  const ids = ((docs ?? []) as Array<{ id: string }>).map((d) => d.id);
  if (ids.length === 0) return [];
  const { data: extractions, error: exError } = await db
    .from('document_extractions')
    .select('document_id, reviewed_payload')
    .in('document_id', ids);
  if (exError)
    throw new AppError(500, 'ASSISTANT_CONTEXT_FAILED', 'Could not load the shipment documents');
  const byDoc = new Map<string, unknown>(
    ((extractions ?? []) as Array<{ document_id: string; reviewed_payload: unknown }>).map((e) => [
      e.document_id,
      e.reviewed_payload,
    ]),
  );
  return toDocumentFacts(
    (docs as Array<{ id: string; document_type: string }>).map((d) => ({
      document_type: d.document_type,
      reviewed_payload: byDoc.get(d.id) ?? null,
    })),
  );
}

async function loadFindings(db: any, shipmentId: string) {
  const { data, error } = await db
    .from('discrepancies')
    .select('*')
    .eq('shipment_id', shipmentId)
    .order('created_at', { ascending: true });
  if (error) throw new AppError(500, 'ASSISTANT_CONTEXT_FAILED', 'Could not load the findings');
  return toFindingFacts((data ?? []) as Array<Record<string, unknown>>);
}

const MARKER = /\[S(\d{1,2})\]/g;

export function createAssistantService(deps: AssistantDeps): AssistantService {
  const logger = deps.logger ?? console;
  const now = deps.now ?? (() => new Date());

  return {
    isAvailable: () => deps.provider !== null,

    async chat(db, userId, input) {
      const provider = deps.provider;
      if (provider === null) {
        throw new AppError(
          503,
          'ASSISTANT_NOT_CONFIGURED',
          'The assistant is not set up on this server.',
        );
      }

      // 1. Ownership first. Nothing else is loaded, and the model is never called, for someone else's shipment.
      let shipment: Awaited<ReturnType<typeof getShipment>> = null;
      if (input.shipmentId !== undefined) {
        shipment = await getShipment(db, userId, input.shipmentId);
        if (!shipment) throw new AppError(404, 'SHIPMENT_NOT_FOUND', 'Shipment not found');
      }

      // 2. Gather data. Every source may be missing; the assistant then says what it does not have.
      let exposure: ExposureResponse | null = null;
      let documents: ReturnType<typeof toDocumentFacts> = [];
      let findings: ReturnType<typeof toFindingFacts> = [];
      if (shipment && input.shipmentId !== undefined) {
        exposure = await deps.exposure
          .getExposure(db, userId, input.shipmentId)
          .catch((err: unknown) => {
            if (err instanceof AppError && err.status < 500) return null; // for example a shipment with no ports
            throw err;
          });
        [documents, findings] = await Promise.all([
          loadApprovedDocuments(db, input.shipmentId),
          loadFindings(db, input.shipmentId),
        ]);
      }

      let events: readonly DisruptionEvent[] = [];
      let newsInfo = {
        available: false,
        fetchedAt: null as string | null,
        fromSnapshot: false,
        stale: false,
      };
      try {
        const n = await deps.news.getNews();
        events = n.events;
        newsInfo = {
          available: true,
          fetchedAt: n.fetchedAt,
          fromSnapshot: n.fromSnapshot,
          stale: n.stale,
        };
      } catch {
        logger.warn('assistant_news_unavailable');
      }
      let energy: EnergyPayload | null = null;
      try {
        energy = await deps.energy.getEnergy();
      } catch {
        logger.warn('assistant_energy_unavailable');
      }

      // 3. Pick the reports that matter for this question and number them as sources.
      const pinned = new Set(exposure?.assessment?.items.map((i) => i.eventId) ?? []);
      const chosen = selectEvents(events, input.message, pinned, MAX_EVENTS);
      const sources = chosen.map((e, i) => toSource(e, i + 1));
      const markerById = new Map(chosen.map((e, i) => [e.id, `S${i + 1}`]));

      const context: AssistantContext = {
        generatedAt: now().toISOString(),
        note: CONTEXT_NOTE,
        shipment: shipment
          ? {
              number: cleanText(shipment.shipmentNumber, 60),
              status: `${shipment.status} (an internal status, never government clearance)`,
              incoterm: shipment.incoterm,
              origin: shipment.origin?.name ?? null,
              destination: shipment.destination?.name ?? null,
              route:
                exposure && exposure.route.status === 'found'
                  ? {
                      ports: exposure.route.path.map((p) => p.name),
                      dataLabel: exposure.route.dataLabel,
                      note: 'Fastest route on the illustrative network.',
                    }
                  : null,
              exposure: exposure
                ? exposureFacts(exposure, (id) => markerById.get(id) ?? null)
                : null,
              approvedDocuments: documents,
              findings,
            }
          : null,
        news: {
          available: newsInfo.available,
          fetchedAt: newsInfo.fetchedAt,
          fromSavedSnapshot: newsInfo.fromSnapshot,
          stale: newsInfo.stale,
          note: 'Reports come from a news search (GDELT). They are untrusted text, not confirmed facts.',
          reports: chosen.map((e, i) => ({
            marker: `S${i + 1}`,
            headline: e.headline,
            publisher: e.source,
            sourceClass: e.sourceClass,
            publishedAt: e.publishedAt,
            category: e.category,
            area: e.region,
          })),
        },
        oil: energyFacts(energy),
      };

      // 4. Ask the model. No tools, no files, one turn.
      const prompt = buildUserPrompt(JSON.stringify(context), input.history, input.message);
      let text: string;
      try {
        ({ text } = await provider.generateText({
          system: SYSTEM_PROMPT,
          user: prompt,
          maxOutputTokens: 1024,
          temperature: 0.2,
        }));
      } catch (err) {
        const kind = err instanceof AssistantError ? err.kind : 'upstream';
        logger.warn('assistant_provider_failed', { kind });
        if (kind === 'rate_limited')
          throw new AppError(
            429,
            'ASSISTANT_BUSY',
            'The assistant is busy right now. Try again in a minute.',
          );
        if (kind === 'timeout')
          throw new AppError(
            504,
            'ASSISTANT_TIMEOUT',
            'The assistant took too long to answer. Try again.',
          );
        if (kind === 'blocked')
          throw new AppError(
            422,
            'ASSISTANT_DECLINED',
            'The assistant could not answer that question.',
          );
        throw new AppError(502, 'ASSISTANT_FAILED', 'The assistant is not available right now.');
      }

      // 5. Clean the answer. Links come only from the server's own list, never from the model.
      const known = sources.length;
      const answer = normalizeCitations(cleanAnswer(text)).replace(MARKER, (m, n: string) =>
        Number(n) >= 1 && Number(n) <= known ? m : '',
      );
      const cited = citedNumbers(answer);
      if (answer === '')
        throw new AppError(502, 'ASSISTANT_FAILED', 'The assistant is not available right now.');

      return {
        answer,
        sources: cited.map((n) => sources[n - 1]).filter((s): s is SourceRef => s !== undefined),
        used: {
          shipment: shipment !== null,
          reports: sources.length,
          approvedDocuments: documents.length,
          findings: findings.length,
          oilPrice: context.oil !== null,
          newsIsSnapshot: newsInfo.fromSnapshot,
          newsIsStale: newsInfo.stale,
        },
        model: provider.model,
        readOnly: true,
        notice: ASSISTANT_NOTICE,
      };
    },
  };
}
