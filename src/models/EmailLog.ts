import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const EmailLogSchema = new Schema(
  {
    to: { type: String, required: true },
    kind: { type: String, enum: ["tree_recap", "pass_confirmation", "owner_link"], required: true },
    treeId: { type: Schema.Types.ObjectId, ref: "Tree" },
    provider: { type: String, enum: ["console", "resend", "gmail"], required: true },
    status: { type: String, enum: ["queued", "sent", "failed"], default: "queued" },
    providerMessageId: String,
    error: String,
  },
  { timestamps: true }
);

export const EmailLog: Model<InferSchemaType<typeof EmailLogSchema>> =
  models.EmailLog || model("EmailLog", EmailLogSchema);
