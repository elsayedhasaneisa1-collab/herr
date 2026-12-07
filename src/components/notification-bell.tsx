"use client";

import Link from "next/link";
import { Bell, BellRing, Check, LoaderCircle } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

type Item = { id: string; title: string; body: string; url: string; createdAt: string };

function base64ToUint8Array(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from([...raw].map((char) => char.charCodeAt(0)));
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [busy, setBusy] = useState(false);
  const previousCount = useRef(0);
  const panelRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async (notify = false) => {
    try {
      const response = await fetch("/api/notifications/list", { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json();
      setItems(data.items);
      if (notify && data.items.length > previousCount.current) {
        const newest = data.items[0];
        toast(newest.title, { description: newest.body, action: { label: "مراجعة", onClick: () => { window.location.href = newest.url; } } });
      }
      previousCount.current = data.items.length;
    } catch {}
  }, []);

  useEffect(() => {
    setPermission("Notification" in window ? Notification.permission : "unsupported");
    load();
    const timer = window.setInterval(() => load(true), 90000);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    const close = (event: MouseEvent) => { if (panelRef.current && !panelRef.current.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  async function enablePush() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      toast.error("هذا المتصفح لا يدعم إشعارات الويب.");
      return;
    }
    setBusy(true);
    try {
      const config = await fetch("/api/notifications/subscribe").then((response) => response.json());
      if (!config.configured || !config.publicKey) throw new Error("خدمة الإشعارات غير مُعدة على الخادم.");
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") throw new Error("لم يتم منح إذن الإشعارات.");
      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      const subscription = existing || await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: base64ToUint8Array(config.publicKey),
      });
      const saved = await fetch("/api/notifications/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription }) });
      if (!saved.ok) throw new Error("تعذر حفظ الاشتراك على الخادم.");
      await fetch("/api/notifications/subscribe", { method: "PUT" });
      toast.success("تم تفعيل إشعارات هذا الجهاز.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "تعذر تفعيل الإشعارات.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="notification-wrap" ref={panelRef}>
    <button type="button" className="icon-button notification-button" aria-label={`الإشعارات${items.length ? `، ${items.length} بانتظار المراجعة` : ""}`} aria-expanded={open} onClick={() => { setOpen(!open); load(); }}>
      {items.length ? <BellRing size={17} strokeWidth={1.5} /> : <Bell size={17} strokeWidth={1.5} />}
      {items.length > 0 && <span className="notification-count">{items.length > 9 ? "9+" : items.length}</span>}
    </button>
    {open && <div className="notification-panel" role="dialog" aria-label="مركز الإشعارات">
      <div className="notification-head"><div><strong>الإشعارات</strong><span>المساهمات التي تنتظر مراجعة الأسرة</span></div><button className="icon-button" onClick={() => setOpen(false)} aria-label="إغلاق">×</button></div>
      <div className="notification-list">
        {items.length === 0 ? <div className="notification-empty"><Check size={20} /><p>لا توجد مساهمات بانتظار المراجعة.</p></div> : items.map((item) => <Link href={item.url} key={item.id} onClick={() => setOpen(false)}><strong>{item.title}</strong><span>{item.body}</span><time>{new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.createdAt))}</time></Link>)}
      </div>
      <div className="notification-footer">
        {permission === "granted" ? <span><Check size={14} /> إشعارات هذا الجهاز مفعّلة</span> : <button className="text-link" disabled={busy || permission === "unsupported"} onClick={enablePush}>{busy && <LoaderCircle size={14} className="spin" />}{permission === "unsupported" ? "المتصفح لا يدعم الإشعارات" : permission === "denied" ? "الإشعارات محظورة من إعدادات المتصفح" : "تفعيل إشعارات هذا الجهاز"}</button>}
      </div>
    </div>}
  </div>;
}
