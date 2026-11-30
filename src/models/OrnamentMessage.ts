import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const OrnamentMessageSchema = new Schema(
  {
    treeId: { type: Schema.Types.ObjectId, ref: "Tree", required: true, index: true },
    senderName: { type: String, required: true, trim: true, maxlength: 40 },
    isAnonymous: { type: Boolean, default: false },
    senderSessionId: { type: String, index: true },
    ornamentId: { type: String, required: true }, // first ornament (kept for simple queries)
    ornamentIds: { type: [String], default: undefined }, // all ornaments of this message; each = one garland
    // Placement is automatic (garland rings by order). posX/posY kept for future manual placement.
    posX: { type: Number, default: 50, min: 0, max: 100 },
    posY: { type: Number, default: 50, min: 0, max: 100 },
    isPaidOrnament: { type: Boolean, default: false },
    priceMNT: { type: Number, default: 0 },
    messageText: { type: String, required: true, maxlength: 1000 },
    isUnlockedEarly: { type: Boolean, default: false },
    // Set when the ornament was created by a paid QPay transaction → makes fulfilment idempotent.
    paymentTxId: { type: Schema.Types.ObjectId, ref: "PaymentTransaction", unique: true, sparse: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export type OrnamentMessageDoc = InferSchemaType<typeof OrnamentMessageSchema> & { _id: unknown };
export const OrnamentMessage: Model<InferSchemaType<typeof OrnamentMessageSchema>> =
  models.OrnamentMessage || model("OrnamentMessage", OrnamentMessageSchema);
