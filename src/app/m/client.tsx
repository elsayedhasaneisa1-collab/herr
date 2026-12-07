"use client";

import { Share2 } from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";

export function AutoPrint() {
  useEffect(() => { const timer = setTimeout(() => window.print(), 500); return () => clearTimeout(timer); }, []);
  return null;
}

export function ShareButton({ title, url }: { title: string; url: string }) {
  return <button type="button" className="btn btn-quiet" onClick={async () => {
    if (navigator.share) await navigator.share({ title, url }).catch(() => undefined);
    else {
      try { await navigator.clipboard.writeText(url); toast.success("تم نسخ الرابط للمشاركة"); } catch { toast.error("تعذر نسخ الرابط."); }
    }
  }}><Share2 size={15} />مشاركة</button>;
}
