import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const EntitlementSchema = new Schema(
  {
    sessionId: { type: String, required: true, index: true },
    treeId: { type: Schema.Types.ObjectId, ref: "Tree", index: true }, // pass is scoped to this tree
    email: { type: String, lowercase: true, trim: true, index: true },
    planType: {
      type: String,
      enum: ["single_ornament", "frame", "early_unlock", "all_access_25000", "extra_tree"],
      required: true,
    },
    unlockedIds: { type: [String], default: [] },
    paymentTxId: { type: Schema.Types.ObjectId, ref: "PaymentTransaction", unique: true, sparse: true },
    expiresAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const Entitlement: Model<InferSchemaType<typeof EntitlementSchema>> =
  models.Entitlement || model("Entitlement", EntitlementSchema);
