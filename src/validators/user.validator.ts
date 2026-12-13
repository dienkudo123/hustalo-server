import { z } from "zod";
export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(50).optional(),
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/).transform(v => v.toLowerCase()).optional(),
}).refine(v => Object.keys(v).length > 0, "At least one field is required");
