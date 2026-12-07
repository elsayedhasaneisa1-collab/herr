import { desc } from "drizzle-orm";
import { db } from "@/db";
import { memorials, reports } from "@/db/schema";
import { Badge } from "@/components/ui";
import { resolveReportAction } from "@/app/admin/actions";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const rows = await db.select({ report: reports, memorial: memorials }).from(reports).innerJoin(memorials, eq(memorials.id, reports.memorialId)).orderBy(desc(reports.createdAt)).limit(100);
  return <section className="panel"><div className="panel-head"><h2>البلاغات وطلبات الإزالة</h2><span className="muted small">آخر 100 بلاغ</span></div>{rows.length === 0 ? <p className="muted">لا توجد بلاغات.</p> : rows.map(({ report, memorial }) => <article className="post-card" key={report.id} style={{ marginBottom: 12 }}><div className="panel-head"><div><strong>{report.reason}</strong><p className="muted small">{memorial.fullName} · /{memorial.slug}</p></div><Badge tone={report.status === "open" ? "danger" : report.status === "reviewing" ? "warning" : "success"}>{report.status === "open" ? "مفتوح" : report.status === "reviewing" ? "قيد المراجعة" : report.status === "resolved" ? "تمت المعالجة" : "مرفوض"}</Badge></div><p>{report.details}</p><p className="muted small">{report.reporterName || "مجهول"} · <span dir="ltr">{report.reporterEmail || "لا بريد"}</span></p><form action={resolveReportAction}><input type="hidden" name="id" value={report.id} /><div className="form-grid"><select className="select" name="status" defaultValue="reviewing"><option value="reviewing">قيد المراجعة</option><option value="resolved">تمت المعالجة</option><option value="rejected">بلاغ غير صحيح</option></select><input className="input" name="resolution" placeholder="قرار المراجعة" /></div><label className="checkbox-row"><input type="checkbox" name="hide" value="yes" /><span>إخفاء الصفحة فورًا لحين استكمال المراجعة</span></label><button className="btn btn-primary" type="submit">حفظ القرار</button></form></article>)}</section>;
}