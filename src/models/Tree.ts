import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { nextNewYearMidnightUB } from "@/lib/time";

const TreeSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    ownerSessionId: { type: String, required: true, index: true },
    ownerKey: { type: String, required: true }, // secret for restoring ownership on another device (sent by email)
    ownerEmail: { type: String, lowercase: true, trim: true },
    ownerName: { type: String, required: true, trim: true, maxlength: 40 },
    baseTreeStyle: { type: String, enum: ["classic", "white", "snowy", "pastel", "midnight"], default: "classic" },
    activeFrameId: { type: String, default: "winter" },
    unlockedFrameIds: { type: [String], default: ["winter"] },
    musicEnabled: { type: Boolean, default: false },
    unlockAt: { type: Date, required: true, default: () => nextNewYearMidnightUB() },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export type TreeDoc = InferSchemaType<typeof TreeSchema> & { _id: unknown };
export const Tree: Model<InferSchemaType<typeof TreeSchema>> = models.Tree || model("Tree", TreeSchema);
