import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("field", className)}>
      <span className="field-label">{label}</span>
      {children}
      {error ? <small className="field-error">{error}</small> : hint ? <small className="field-hint">{hint}</small> : null}
    </label>
  );
}

export function Badge({ children, tone = "neutral", className }: { children: ReactNode; tone?: "neutral" | "success" | "warning" | "danger"; className?: string }) {
  return <span className={cn("badge", `badge-${tone}`, className)}>{children}</span>;
}

export function StatCard({ label, value, note }: { label: string; value: ReactNode; note?: string }) {
  return <div className="stat-cell"><span className="stat-label">{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div>;
}

export function SectionTitle({ eyebrow, title, text, align = "start" }: { eyebrow?: string; title: string; text?: string; align?: "start" | "center" }) {
  return <div className={cn("section-heading", align === "center" && "section-heading-center")}>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2>{title}</h2>{text && <p>{text}</p>}</div>;
}

export function Pagination({ page, totalPages, basePath }: { page: number; totalPages: number; basePath: string }) {
  if (totalPages <= 1) return null;
  return <nav className="pagination" aria-label="تصفح الصفحات">{page > 1 && <a className="btn btn-quiet btn-sm" href={`${basePath}?page=${page - 1}`}>السابق</a>}<span>صفحة {page} من {totalPages}</span>{page < totalPages && <a className="btn btn-quiet btn-sm" href={`${basePath}?page=${page + 1}`}>التالي</a>}</nav>;
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-index">٠</span><h3>{title}</h3><p>{text}</p>{action}</div>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden="true" />;
}

export function PageSkeleton() {
  return <div className="container page-skeleton" aria-label="جارٍ تحميل الصفحة"><Skeleton className="skeleton-title" /><Skeleton className="skeleton-line" /><div className="skeleton-grid"><Skeleton /><Skeleton /><Skeleton /></div></div>;
}
