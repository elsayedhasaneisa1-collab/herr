import { desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { memorials, users } from "@/db/schema";
import { Badge, Pagination } from "@/components/ui";
import { setUserRoleAction, setUserStatusAction } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ page?: string; q?: string }> }) {
  const { page: pageParam, q = "" } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const limit = 20;
  const condition = q ? or(ilike(users.email, `%${q.slice(0, 80)}%`), ilike(users.name, `%${q.slice(0, 80)}%`)) : undefined;
  const [rows, countRows] = await Promise.all([
    db.select({ user: users, pages: sql<number>`count(${memorials.id})::int` }).from(users).leftJoin(memorials, eq(memorials.ownerId, users.id)).where(condition).groupBy(users.id).orderBy(desc(users.createdAt)).limit(limit).offset((page - 1) * limit),
    db.select({ count: sql<number>`count(*)::int` }).from(users).where(condition),
  ]);
  const totalPages = Math.ceil((countRows[0]?.count ?? 0) / limit);
  return <section className="panel"><div className="panel-head"><h2>إدارة المستخدمين</h2><form><input className="input" name="q" defaultValue={q} placeholder="بحث بالاسم أو البريد" style={{ maxWidth: 240 }} /></form></div><div className="table-wrap"><table className="data-table"><thead><tr><th>المستخدم</th><th>الدور</th><th>الحالة</th><th>الصفحات</th><th>إجراءات</th></tr></thead><tbody>{rows.map(({ user, pages }) => <tr key={user.id}><td><strong>{user.name}</strong><br /><span className="muted small" dir="ltr">{user.email}</span></td><td><Badge>{user.role === "admin" ? "مدير" : "مستخدم"}</Badge></td><td><Badge tone={user.status === "active" ? "success" : "danger"}>{user.status === "active" ? "نشط" : "موقوف"}</Badge></td><td>{pages}</td><td><div className="admin-actions"><form action={setUserStatusAction}><input type="hidden" name="id" value={user.id} /><input type="hidden" name="mode" value={user.status === "active" ? "suspended" : "active"} /><button className="btn btn-quiet" type="submit">{user.status === "active" ? "إيقاف" : "تفعيل"}</button></form><form action={setUserRoleAction}><input type="hidden" name="id" value={user.id} /><input type="hidden" name="role" value={user.role === "admin" ? "user" : "admin"} /><button className="btn btn-quiet" type="submit">{user.role === "admin" ? "إزالة الإدارة" : "جعله مديرًا"}</button></form></div></td></tr>)}</tbody></table></div><Pagination page={page} totalPages={totalPages} basePath="/admin/users" /></section>;
}