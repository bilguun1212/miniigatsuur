import { Types } from "mongoose";
import { PaymentTransaction } from "@/models/PaymentTransaction";
import { OrnamentMessage } from "@/models/OrnamentMessage";
import { Entitlement } from "@/models/Entitlement";
import { Tree } from "@/models/Tree";
import { getFrame } from "@/lib/catalog";
import { nextNewYearMidnightUB } from "@/lib/time";
import { emailService, emailLayout } from "@/services/email";
import type { OrnamentDraft } from "@/lib/validate";

/**
 * Marks a transaction paid and grants what was bought. Safe to call many times
 * (webhook + polling race): the status flip is atomic and every grant is an upsert/$addToSet
 * keyed by the transaction id.
 */
export async function markPaidAndFulfill(txId: string | Types.ObjectId) {
  await PaymentTransaction.updateOne({ _id: txId, status: "pending" }, { $set: { status: "paid", paidAt: new Date() } });
  const tx = await PaymentTransaction.findById(txId);
  if (!tx || tx.status !== "paid") return tx;
  if (tx.fulfilledAt) return tx; // already granted

  const base = { sessionId: tx.sessionId, paymentTxId: tx._id };

  switch (tx.targetType) {
    case "ornament": {
      const d = tx.payload as OrnamentDraft & { senderSessionId: string };
      const ids = d.ornamentIds?.length ? d.ornamentIds : tx.targetId.split(",");
      await OrnamentMessage.updateOne(
        { paymentTxId: tx._id },
        {
          $setOnInsert: {
            treeId: tx.treeId,
            senderName: d.senderName,
            isAnonymous: d.isAnonymous,
            senderSessionId: d.senderSessionId,
            ornamentId: ids[0],
            ornamentIds: ids,
            messageText: d.messageText,
            isPaidOrnament: true,
            priceMNT: tx.amountMNT,
            paymentTxId: tx._id,
          },
        },
        { upsert: true }
      );
      await Entitlement.updateOne(base, { $setOnInsert: { ...base, planType: "single_ornament", unlockedIds: ids } }, { upsert: true });
      break;
    }
    case "frame": {
      const frame = getFrame(tx.targetId);
      await Tree.updateOne(
        { _id: tx.treeId },
        {
          $addToSet: { unlockedFrameIds: tx.targetId },
          $set: { activeFrameId: tx.targetId, ...(frame?.music ? { musicEnabled: true } : {}) },
        }
      );
      await Entitlement.updateOne(base, { $setOnInsert: { ...base, planType: "frame", unlockedIds: [tx.targetId] } }, { upsert: true });
      break;
    }
    case "early_unlock": {
      await OrnamentMessage.updateOne({ _id: tx.targetId, treeId: tx.treeId }, { $set: { isUnlockedEarly: true } });
      await Entitlement.updateOne(base, { $setOnInsert: { ...base, planType: "early_unlock", unlockedIds: [tx.targetId] } }, { upsert: true });
      break;
    }
    case "tree": {
      const d = tx.payload as { ownerName: string; baseTreeStyle: string; slug: string; ownerKey: string };
      await Tree.updateOne(
        { slug: d.slug },
        {
          $setOnInsert: {
            slug: d.slug,
            ownerSessionId: tx.sessionId,
            ownerKey: d.ownerKey,
            ownerName: d.ownerName,
            baseTreeStyle: d.baseTreeStyle,
            activeFrameId: "winter",
            unlockedFrameIds: ["winter"],
            musicEnabled: false,
            unlockAt: nextNewYearMidnightUB(),
          },
        },
        { upsert: true }
      );
      await Entitlement.updateOne(base, { $setOnInsert: { ...base, planType: "extra_tree", unlockedIds: [d.slug] } }, { upsert: true });
      break;
    }
    case "all_access": {
      const email = (tx.payload as { email?: string } | undefined)?.email;
      await Entitlement.updateOne(
        base,
        { $setOnInsert: { ...base, treeId: tx.treeId, planType: "all_access_25000", email, unlockedIds: ["*"] } },
        { upsert: true }
      );
      if (email) {
        await emailService.send({
          to: email,
          kind: "pass_confirmation",
          subject: "Бүрэн Багц идэвхжлээ — 25,000₮",
          html: emailLayout(
            "Бүрэн Багц идэвхжлээ",
            `<p>Баярлалаа! Таны <b>Бүрэн Багц (25,000₮)</b> амжилттай идэвхжлээ.</p>
             <ul><li>Бүх мэндчилгээг шөнө дундаас өмнө унших</li><li>Бүх хүрээ, сэдэв, хөгжим</li>
             <li>Бүх чимэглэл үнэгүй</li><li>Имэйл архив</li></ul>`
          ),
        });
      }
      break;
    }
  }

  tx.fulfilledAt = new Date();
  await tx.save();
  return tx;
}
