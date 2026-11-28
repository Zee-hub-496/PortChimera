import { z } from 'zod';

const turn = z
  .object({
    role: z.enum(['user', 'assistant']),
    content: z.string().trim().min(1).max(2000),
  })
  .strict();

/** Body of POST /api/assistant/chat. Unknown fields (a user id, a prompt) are rejected. */
export const chatBodySchema = z
  .object({
    message: z.string().trim().min(1, 'Write a question').max(1000),
    shipmentId: z.string().uuid().optional(),
    history: z.array(turn).max(8).default([]),
  })
  .strict();

export type ChatBody = z.infer<typeof chatBodySchema>;
