import { Schema, model } from "mongoose";
const friendshipSchema = new Schema({
  requesterId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  addresseeId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  pairKey: { type: String, required: true, unique: true, index: true },
  status: { type: String, enum: ["PENDING", "ACCEPTED", "REJECTED", "BLOCKED"], required: true },
  blockedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
}, { timestamps: true });
friendshipSchema.index({ requesterId: 1, status: 1 });
friendshipSchema.index({ addresseeId: 1, status: 1 });
export const Friendship = model("Friendship", friendshipSchema);
