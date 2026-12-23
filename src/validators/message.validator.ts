import { z } from "zod";
export const editMessageSchema = z.object({ content: z.string().trim().min(1).max(10000) });
export const reactMessageSchema = z.object({ emoji: z.string().trim().min(1).max(16) });
export const socketMessageSchema = z.object({
  clientMessageId: z.string().min(1).max(100),
  conversationId: z.string().min(1),
  type: z.enum(["TEXT", "IMAGE", "FILE"]),
  content: z.string().max(10000).optional(),
  file: z.object({ url: z.string().min(1), name: z.string().min(1), mimeType: z.string().min(1), size: z.number().nonnegative() }).optional(),
  replyToMessageId: z.string().min(1).optional(),
}).superRefine((v, ctx) => {
  if (v.type === "TEXT" && !v.content?.trim()) ctx.addIssue({ code: "custom", message: "Text message requires content" });
  if ((v.type === "IMAGE" || v.type === "FILE") && !v.file) ctx.addIssue({ code: "custom", message: "File message requires file metadata" });
});
export type SocketMessageInput = z.infer<typeof socketMessageSchema>;
