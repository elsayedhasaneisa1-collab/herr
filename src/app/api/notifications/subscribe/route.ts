import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { pushConfigured, sendPushToUser } from "@/lib/push";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ configured: pushConfigured(), publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const body = await request.json().catch(() => null);
  const subscription = body?.subscription;
  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
    return NextResponse.json({ error: "INVALID_SUBSCRIPTION" }, { status: 400 });
  }
  await db
    .insert(pushSubscriptions)
    .values({
      userId: user.id,
      endpoint: String(subscription.endpoint).slice(0, 2000),
      p256dh: String(subscription.keys.p256dh).slice(0, 500),
      auth: String(subscription.keys.auth).slice(0, 500),
      userAgent: request.headers.get("user-agent")?.slice(0, 300),
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: { userId: user.id, p256dh: String(subscription.keys.p256dh).slice(0, 500), auth: String(subscription.keys.auth).slice(0, 500) },
    });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body?.endpoint) return NextResponse.json({ error: "INVALID_SUBSCRIPTION" }, { status: 400 });
  await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, String(body.endpoint)));
  return NextResponse.json({ ok: true });
}

export async function PUT() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const result = await sendPushToUser(user.id, { title: "إشعارات سيرتنا جاهزة", body: "ستصلك تنبيهات بالمساهمات الجديدة التي تحتاج مراجعة الأسرة.", url: "/dashboard" });
  return NextResponse.json(result);
}
