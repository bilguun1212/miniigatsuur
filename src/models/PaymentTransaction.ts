import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

export type TargetType = "ornament" | "frame" | "early_unlock" | "all_access" | "tree";

const PaymentTransactionSchema = new Schema(
  {
    sessionId: { type: String, required: true, index: true },
    treeId: { type: Schema.Types.ObjectId, ref: "Tree" },
    targetType: { type: String, enum: ["ornament", "frame", "early_unlock", "all_access", "tree"], required: true },
    targetId: { type: String, required: true }, // ornamentId | frameId | ornamentMessageId | "all_access_25000"
    amountMNT: { type: Number, required: true }, // catalog price
    chargedMNT: { type: Number }, // what the provider was asked to charge (differs only in test mode)
    provider: { type: String, enum: ["qpay", "byl", "mock"], default: "qpay" },
    mode: { type: String, enum: ["mock", "live", "byl"], required: true },
    payUrl: String,
    qpayInvoiceId: { type: String, index: true }, // QPay or Byl invoice id
    qrText: String,
    qrImage: String, // data URL or base64 PNG
    deepLinks: { type: [{ name: String, description: String, logo: String, link: String }], default: [] },
    // Draft data needed to fulfil (e.g. the ornament message to hang once paid).
    payload: { type: Schema.Types.Mixed },
    status: { type: String, enum: ["pending", "paid", "failed"], default: "pending", index: true },
    paidAt: Date,
    fulfilledAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const PaymentTransaction: Model<InferSchemaType<typeof PaymentTransactionSchema>> =
  models.PaymentTransaction || model("PaymentTransaction", PaymentTransactionSchema);
