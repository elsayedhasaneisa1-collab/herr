import { createHash, timingSafeEqual } from "crypto";
import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";

export function cleanText(value: FormDataEntryValue | string | null | undefined, max = 5000) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, max);
}

export function slugify(value: string) {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9؀-ۿ]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 70) || `seera-${Math.random().toString(36).slice(2, 9)}`
  );
}

export function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function getRequestIp() {
  const store = await headers();
  return store.get("x-forwarded-for")?.split(",")[0]?.trim() || store.get("x-real-ip") || "unknown";
}

export function hashIp(ip: string) {
  return createHash("sha256").update(`${process.env.IP_HASH_SALT || "seeratna-local"}:${ip}`).digest("hex");
}

export async function rateLimit(key: string, limit: number, windowSeconds: number) {
  const result = await db.execute(sql`
    INSERT INTO rate_limits (key, count, reset_at)
    VALUES (${key}, 1, NOW() + (${windowSeconds} * INTERVAL '1 second'))
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limits.reset_at <= NOW() THEN 1 ELSE rate_limits.count + 1 END,
      reset_at = CASE WHEN rate_limits.reset_at <= NOW() THEN NOW() + (${windowSeconds} * INTERVAL '1 second') ELSE rate_limits.reset_at END
    RETURNING count
  `);
  const row = result.rows[0] as { count?: number } | undefined;
  return Number(row?.count ?? 1) <= limit;
}

export async function assertSameOrigin() {
  const store = await headers();
  const origin = store.get("origin");
  const host = store.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) throw new Error("INVALID_ORIGIN");
    } catch {
      throw new Error("INVALID_ORIGIN");
    }
  }
}