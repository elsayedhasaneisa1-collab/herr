import { desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { Pagination } from "@/components/ui";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const limit = 30;
  const [rows, countRows] = await Promise.all([
    db.select({ log: auditLogs, actor: users.email }).from(auditLogs).leftJoin(users, eq(users.id, auditLogs.actorId)).orderBy(desc(auditLogs.createdAt)).limit(limit).offset((page - 1) * limit),
    db.select({ count: sql<number>`count(*)::int` }).from(auditLogs),
  ]);
  return <section className="panel"><div className="panel-head"><h2>سجل العمليات الإدارية</h2><span className="muted small">لا يحتوي على كلمات مرور أو رموز جلسات</span></div><div className="table-wrap"><table className="data-table"><thead><tr><th>الوقت</th><th>المنفذ</th><th>العملية</th><th>الكيان</th><th>المعرف</th></tr></thead><tbody>{rows.map(({ log, actor }) => <tr key={log.id}><td>{new Intl.DateTimeFormat("ar-EG", { dateStyle: "short", timeStyle: "short" }).format(log.createdAt)}</td><td dir="ltr">{actor || "نظام"}</td><td>{log.action}</td><td>{log.entityType}</td><td dir="ltr">{log.entityId}</td></tr>)}</tbody></table></div><Pagination page={page} totalPages={Math.ceil((countRows[0]?.count ?? 0) / limit)} basePath="/admin/audit" /></section>;
}