import { z } from "zod";
export const directConversationSchema = z.object({ userId: z.string().min(1) });
export const groupConversationSchema = z.object({
  name: z.string().trim().min(1).max(100),
  memberIds: z.array(z.string().min(1)).min(2).max(49),
});
export const updateConversationSchema = z.object({ name: z.string().trim().min(1).max(100).optional(), avatarUrl: z.string().url().nullable().optional() }).refine(v => Object.keys(v).length > 0, "At least one field is required");
export const addMembersSchema = z.object({ userIds: z.array(z.string().min(1)).min(1).max(49) });
