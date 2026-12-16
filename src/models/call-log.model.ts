import { Schema, model } from "mongoose";
const callLogSchema = new Schema(
  {
    callerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    receiverId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      default: null,
    },
    type: { type: String, enum: ["AUDIO", "VIDEO"], required: true },
    status: {
      type: String,
      enum: ["RINGING", "COMPLETED", "MISSED", "REJECTED", "BUSY", "FAILED"],
      default: "RINGING",
    },
    startedAt: { type: Date, default: Date.now },
    answeredAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
    duration: { type: Number, default: 0 },
  },
  { timestamps: true },
);
callLogSchema.index({ callerId: 1, createdAt: -1 });
callLogSchema.index({ receiverId: 1, createdAt: -1 });
export const CallLog = model("CallLog", callLogSchema);
