import * as webpush from "web-push";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";

export type PushPayload = { title: string; body: string; url?: string; tag?: string };

export function pushConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

export async function sendPushToUser(userId: string, payload: PushPayload) {
  if (!pushConfigured()) return { sent: 0, skipped: true };
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:support@seeratna.local",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  const subscriptions = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
  let sent = 0;
  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await webpush.sendNotification(
          { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
          JSON.stringify({ ...payload, icon: "/icons/icon-192.png", badge: "/icons/icon-96.png" }),
          { TTL: 3600, urgency: "normal" },
        );
        sent += 1;
      } catch (error) {
        const statusCode = typeof error === "object" && error && "statusCode" in error ? Number(error.statusCode) : 0;
        if (statusCode === 404 || statusCode === 410) {
          await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, subscription.id));
        }
      }
    }),
  );
  return { sent, skipped: false };
}

export async function notifyMemorialManagers(memorialId: string, payload: PushPayload) {
  const result = await db.execute<{ user_id: string }>(sql`
    SELECT DISTINCT fm.user_id FROM family_members fm
    WHERE fm.status = 'active' AND fm.role IN ('owner','editor') AND fm.user_id IS NOT NULL
      AND (fm.family_id = (SELECT family_id FROM memorials WHERE id = ${memorialId})
        OR fm.family_id IN (SELECT family_id FROM family_memorials WHERE memorial_id = ${memorialId}))
  `);
  const owner = await db.execute<{ owner_id: string }>(sql`SELECT owner_id FROM memorials WHERE id = ${memorialId}`);
  const ids = new Set<string>(result.rows.map((row) => row.user_id));
  if (owner.rows[0]?.owner_id) ids.add(owner.rows[0].owner_id);
  await Promise.all([...ids].map((id) => sendPushToUser(id, payload)));
}
