import { desc, eq, sql } from "drizzle-orm";
import { Activity, Archive, CreditCard, Flag, HardDrive, Users } from "lucide-react";
import { db } from "@/db";
import { auditLogs, media, memorials, payments, reports, users } from "@/db/schema";
import { StatCard } from "@/components/ui";
import { formatMoney } from "@/lib/utils";
import { Reveal } from "@/components/motion";

export default async function AdminDashboard() {
  const [userCount, memorialCount, publishedCount, reportCount, paymentRows, storageRows, recentAudit] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(users),
    db.select({ count: sql<number>`count(*)::int` }).from(memorials),
    db.select({ count: sql<number>`count(*)::int` }).from(memorials).where(eq(memorials.status, "published")),
    db.select({ count: sql<number>`count(*)::int` }).from(reports).where(eq(reports.status, "open")),
    db.select({ amount: payments.amount }).from(payments).where(eq(payments.status, "paid")),
    db.select({ bytes: sql<number>`coalesce(sum(${media.byteSize}),0)::bigint`, count: sql<number>`count(*)::int` }).from(media),
    db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(8),
  ]);
  const revenue = paymentRows.reduce((sum, row) => sum + row.amount, 0);
  const storageMb = Number(storageRows[0]?.bytes ?? 0) / 1024 / 1024;
  return <Reveal><div className="dashboard-head"><div><span className="eyebrow">لوحة المؤشرات</span><h1>نبض المنصة</h1><p>بيانات حقيقية من قاعدة البيانات، لا أرقام تجريبية.</p></div></div>
    <div className="stats-grid"><StatCard label="المستخدمون" value={userCount[0]?.count ?? 0} /><StatCard label="الصفحات" value={memorialCount[0]?.count ?? 0} note={`${publishedCount[0]?.count ?? 0} منشورة`} /><StatCard label="بلاغات مفتوحة" value={reportCount[0]?.count ?? 0} /><StatCard label="إيرادات موثقة" value={formatMoney(revenue)} note="عمليات مدفوعة فقط" /><StatCard label="التخزين" value={`${storageMb.toFixed(1)} MB`} note={`${storageRows[0]?.count ?? 0} ملف`} /><StatCard label="الصلاحيات" value="RBAC" note="تحقق خادم لكل عملية" /></div>
    <section className="panel"><div className="panel-head"><h2>آخر العمليات الإدارية</h2><Activity size={18} style={{ color: "var(--earth)" }} /></div><div className="table-wrap"><table className="data-table"><thead><tr><th>العملية</th><th>الكيان</th><th>الوقت</th></tr></thead><tbody>{recentAudit.map((item) => <tr key={item.id}><td>{item.action}</td><td>{item.entityType}</td><td>{new Intl.DateTimeFormat("ar-EG", { dateStyle: "short", timeStyle: "short" }).format(item.createdAt)}</td></tr>)}</tbody></table></div></section></Reveal>;
}
