"use client";

import Link from "next/link";
import { ArrowLeft, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { InstallButton } from "@/components/install-button";

const links = [["/archive", "فكرة الأرشيف"], ["/pricing", "الباقات"], ["/help", "المساعدة"], ["/privacy", "الخصوصية"]];

export function MobileNav({ authenticated }: { authenticated: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", close);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", close); };
  }, [open]);
  return <div className="mobile-nav-wrap">
    <button className="icon-button mobile-menu-button" type="button" aria-label="فتح القائمة" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={20} strokeWidth={1.5} /></button>
    {open && createPortal(<div className="mobile-drawer" role="dialog" aria-modal="true" aria-label="قائمة التنقل">
      <button className="drawer-backdrop" aria-label="إغلاق القائمة" onClick={() => setOpen(false)} />
      <div className="drawer-panel">
        <div className="drawer-head"><span>القائمة</span><button className="icon-button" onClick={() => setOpen(false)} aria-label="إغلاق"><X size={19} /></button></div>
        <nav>{links.map(([href, label], index) => <Link href={href} key={href} onClick={() => setOpen(false)}><small>0{index + 1}</small><span>{label}</span><ArrowLeft size={17} /></Link>)}</nav>
        <div className="drawer-footer"><InstallButton className="btn btn-secondary btn-block" /><Link className="btn btn-primary btn-block" href={authenticated ? "/dashboard" : "/auth/register"} onClick={() => setOpen(false)}>{authenticated ? "الذهاب إلى أرشيفك" : "ابدأ صفحة تذكارية"}</Link></div>
      </div>
    </div>, document.body)}
  </div>;
}
