import { Schema, model } from "mongoose";
const messageSchema = new Schema(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    senderId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    clientMessageId: { type: String, required: true },
    type: {
      type: String,
      enum: ["TEXT", "IMAGE", "FILE", "SYSTEM"],
      required: true,
    },
    content: { type: String, default: null },
    file: {
      url: { type: String, default: null },
      name: { type: String, default: null },
      mimeType: { type: String, default: null },
      size: { type: Number, default: null },
    },
    replyToMessageId: {
      type: Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },
    editedAt: { type: Date, default: null },
    recalledAt: { type: Date, default: null },
    reactions: {
      type: [
        {
          emoji: { type: String, required: true },
          userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
        },
      ],
      default: [],
    },
  },
  { timestamps: true },
);
messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ senderId: 1, clientMessageId: 1 }, { unique: true });
messageSchema.index({ conversationId: 1, content: "text" });
export const Message = model("Message", messageSchema);
