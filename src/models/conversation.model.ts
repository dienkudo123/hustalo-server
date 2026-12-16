import { Schema, model } from "mongoose";
const conversationSchema = new Schema(
  {
    type: { type: String, enum: ["DIRECT", "GROUP"], required: true },
    directKey: { type: String, required: false },
    name: { type: String, default: null, trim: true },
    avatarUrl: { type: String, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    lastMessageId: {
      type: Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },
  },
  { timestamps: true },
);
conversationSchema.index(
  { directKey: 1 },
  { unique: true, partialFilterExpression: { directKey: { $type: "string" } } },
);
conversationSchema.index({ updatedAt: -1 });
export const Conversation = model("Conversation", conversationSchema);
