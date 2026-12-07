"use client";

import { Download, Share, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { usePwaInstall } from "@/components/pwa-provider";

export function InstallButton({ className = "btn btn-quiet" }: { className?: string }) {
  const { canInstall, installed, ios, promptInstall } = usePwaInstall();
  const [showIos, setShowIos] = useState(false);
  if (installed) return null;
  if (!canInstall && !ios) return null;
  return <>
    <button className={className} type="button" onClick={async () => { if (ios) setShowIos(true); else if (!(await promptInstall())) toast("يمكنك التثبيت من قائمة المتصفح"); }}><Download size={16} />تثبيت التطبيق</button>
    {showIos && <div className="install-sheet" role="dialog" aria-modal="true" aria-label="تثبيت سيرتنا على iPhone"><button className="install-backdrop" aria-label="إغلاق" onClick={() => setShowIos(false)} /><div className="install-dialog"><button className="icon-button install-close" onClick={() => setShowIos(false)} aria-label="إغلاق"><X size={17} /></button><span className="eyebrow">ثبّت سيرتنا</span><h2>احتفظ بالأرشيف قريبًا</h2><p>من Safari اضغط زر المشاركة <Share size={15} /> ثم اختر «إضافة إلى الشاشة الرئيسية».</p></div></div>}
  </>;
}
