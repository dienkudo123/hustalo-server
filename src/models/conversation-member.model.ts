import { Schema, model } from "mongoose";
const memberSchema = new Schema(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    role: { type: String, enum: ["OWNER", "MEMBER"], default: "MEMBER" },
    joinedAt: { type: Date, default: Date.now },
    lastReadMessageId: {
      type: Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },
    muted: { type: Boolean, default: false },
    leftAt: { type: Date, default: null },
  },
  { timestamps: true },
);
memberSchema.index({ conversationId: 1, userId: 1 }, { unique: true });
export const ConversationMember = model("ConversationMember", memberSchema);
