import { randomUUID } from "crypto";
import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import path from "path";
import sharp from "sharp";
import { db } from "@/db";
import { media } from "@/db/schema";

const STORAGE_ROOT = path.join(process.cwd(), "storage", "uploads");
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_AUDIO_BYTES = 12 * 1024 * 1024;

export async function storeImage(file: File, memorialId: string, uploaderId: string) {
  if (!file || file.size === 0) return null;
  if (file.size > MAX_IMAGE_BYTES) throw new Error("حجم الصورة أكبر من 8 ميجابايت.");
  const input = Buffer.from(await file.arrayBuffer());
  let output: Buffer;
  let info: { width: number; height: number };
  try {
    const result = await sharp(input, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize({ width: 2200, height: 2200, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });
    output = result.data;
    info = result.info;
  } catch {
    throw new Error("الملف ليس صورة صالحة. الأنواع المدعومة: JPG وPNG وWebP.");
  }
  if (output.length > MAX_IMAGE_BYTES) throw new Error("تعذر ضغط الصورة إلى الحجم المسموح.");
  const key = `${new Date().getFullYear()}/${randomUUID()}.webp`;
  const fullPath = path.join(STORAGE_ROOT, key);
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, output, { flag: "wx", mode: 0o600 });
  const [record] = await db
    .insert(media)
    .values({
      memorialId,
      uploaderId,
      kind: "image",
      storageKey: key,
      mimeType: "image/webp",
      byteSize: output.length,
      alt: `${info.width}×${info.height}`,
      status: "approved",
    })
    .returning();
  return record;
}

export async function storeAudio(file: File, memorialId: string, uploaderId: string | null, status: "approved" | "pending" = "approved") {
  if (!file || file.size === 0) return null;
  if (file.size > MAX_AUDIO_BYTES) throw new Error("حجم التسجيل أكبر من 12 ميجابايت.");
  const signatures: Record<string, (b: Buffer) => boolean> = {
    "audio/mpeg": (b) => b.length > 3 && (b.subarray(0, 3).toString() === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)),
    "audio/wav": (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WAVE",
    "audio/ogg": (b) => b.subarray(0, 4).toString() === "OggS",
    "audio/webm": (b) => b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3,
    "audio/mp4": (b) => b.subarray(4, 8).toString() === "ftyp",
  };
  const input = Buffer.from(await file.arrayBuffer());
  const detected = Object.entries(signatures).find(([, test]) => test(input))?.[0];
  if (!detected) throw new Error("صيغة الصوت غير مدعومة. استخدم MP3 أو WAV أو OGG.");
  const extension = detected === "audio/mpeg" ? "mp3" : detected === "audio/wav" ? "wav" : detected === "audio/ogg" ? "ogg" : detected === "audio/webm" ? "webm" : "m4a";
  const key = `${new Date().getFullYear()}/${randomUUID()}.${extension}`;
  const fullPath = path.join(STORAGE_ROOT, key);
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, input, { flag: "wx", mode: 0o600 });
  const [record] = await db
    .insert(media)
    .values({ memorialId, uploaderId, kind: "audio", storageKey: key, mimeType: detected, byteSize: input.length, status })
    .returning();
  return record;
}

export async function readMediaFile(storageKey: string) {
  const safe = storageKey.split("/").filter((part) => part && part !== "." && part !== "..").join("/");
  return readFile(path.join(STORAGE_ROOT, safe));
}

export async function removeMediaFile(storageKey: string) {
  const safe = storageKey.split("/").filter((part) => part && part !== "." && part !== "..").join("/");
  await unlink(path.join(STORAGE_ROOT, safe)).catch(() => undefined);
}