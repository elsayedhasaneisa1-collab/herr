"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function CopyButton({ value, label = "نسخ الرابط" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return <button type="button" className="btn btn-quiet" onClick={async () => {
    try { await navigator.clipboard.writeText(value); setCopied(true); toast.success("تم نسخ الرابط"); setTimeout(() => setCopied(false), 1800); }
    catch { toast.error("تعذر النسخ. حدّد الرابط وانسخه يدويًا."); }
  }}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? "تم النسخ" : label}</button>;
}

export function PrintButton({ label = "طباعة / حفظ PDF" }: { label?: string }) {
  return <button type="button" className="btn btn-quiet" onClick={() => window.print()}>{label}</button>;
}
