import { AppError } from '../../middleware/errorHandler.js';
import type { AssistantService } from './service.ts';
import type { ChatBody } from './schemas.ts';

interface Req {
  body?: unknown;
  db?: unknown;
  auth?: { userId: string };
}
interface Res {
  json(body: unknown): unknown;
}

export function assistantHandlers({
  assistant,
  parseChat,
}: {
  assistant: AssistantService;
  parseChat: (input: unknown) => ChatBody;
}) {
  return {
    /** GET /api/assistant/status */
    status(_req: Req, res: Res) {
      res.json({ data: { available: assistant.isAvailable(), readOnly: true } });
    },

    /** POST /api/assistant/chat */
    async chat(req: Req, res: Res) {
      const userId = req.auth?.userId;
      if (typeof userId !== 'string' || userId === '')
        throw new AppError(401, 'UNAUTHENTICATED', 'Sign in required');
      const body = parseChat(req.body);
      res.json({
        data: await assistant.chat(req.db, userId, {
          message: body.message,
          shipmentId: body.shipmentId,
          history: body.history,
        }),
      });
    },
  };
}
