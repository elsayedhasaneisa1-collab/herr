import { desc } from "drizzle-orm";
import { db } from "@/db";
import { supportMessages } from "@/db/schema";
import { Badge } from "@/components/ui";
import { closeSupportAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export default async function AdminSupportPage() {
  const rows = await db.select().from(supportMessages).orderBy(desc(supportMessages.createdAt)).limit(100);
  return <section className="panel"><div className="panel-head"><h2>رسائل الدعم</h2></div>{rows.length === 0 ? <p className="muted">لا توجد رسائل.</p> : rows.map((item) => <article className="post-card" key={item.id} style={{ marginBottom: 12 }}><div className="panel-head"><div><strong>{item.subject}</strong><p className="muted small">{item.name} · <span dir="ltr">{item.email}</span></p></div><Badge tone={item.status === "open" ? "warning" : "success"}>{item.status === "open" ? "مفتوحة" : "مغلقة"}</Badge></div><p style={{ whiteSpace: "pre-line" }}>{item.message}</p><form action={closeSupportAction}><input type="hidden" name="id" value={item.id} /><input type="hidden" name="status" value={item.status === "open" ? "closed" : "open"} /><button className="btn btn-quiet" type="submit">{item.status === "open" ? "إغلاق الرسالة" : "إعادة فتحها"}</button></form></article>)}</section>;
}