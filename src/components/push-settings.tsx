"use client";

import { Bell, BellOff, Check, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

function keyToBytes(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const raw = window.atob((value + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((char) => char.charCodeAt(0)));
}

export function PushSettings() {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [subscribed, setSubscribed] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setPermission("Notification" in window ? Notification.permission : "unsupported");
    if ("serviceWorker" in navigator) navigator.serviceWorker.ready.then((registration) => registration.pushManager.getSubscription()).then((subscription) => setSubscribed(Boolean(subscription))).catch(() => undefined);
  }, []);
  async function enable() {
    setBusy(true);
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) throw new Error("هذا المتصفح لا يدعم إشعارات الويب.");
      const config = await fetch("/api/notifications/subscribe").then((response) => response.json());
      if (!config.configured || !config.publicKey) throw new Error("خدمة الإشعارات غير مُعدة على الخادم.");
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") throw new Error("لم يتم منح إذن الإشعارات.");
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription() || await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(config.publicKey) });
      const response = await fetch("/api/notifications/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription }) });
      if (!response.ok) throw new Error("تعذر حفظ الاشتراك.");
      await fetch("/api/notifications/subscribe", { method: "PUT" });
      setSubscribed(true);
      toast.success("تم تفعيل إشعارات هذا الجهاز وإرسال إشعار تجريبي.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "تعذر تفعيل الإشعارات."); }
    finally { setBusy(false); }
  }
  async function disable() {
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await fetch("/api/notifications/subscribe", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: subscription.endpoint }) });
        await subscription.unsubscribe();
      }
      setSubscribed(false);
      toast.success("تم إيقاف إشعارات هذا الجهاز.");
    } catch { toast.error("تعذر إيقاف الاشتراك على هذا الجهاز."); }
    finally { setBusy(false); }
  }
  return <div className="notification-settings">
    <p className="muted small">{subscribed ? "هذا الجهاز مشترك في إشعارات المساهمات التي تحتاج مراجعة الأسرة." : "تفعيل الإشعارات اختياري. يمكنك إيقافها من هنا أو من إعدادات المتصفح."}</p>
    {permission === "denied" ? <p className="form-message error">الإشعارات محظورة. افتح إعدادات الموقع في المتصفح ثم اسمح بالإشعارات.</p> : <button type="button" className={`btn ${subscribed ? "btn-quiet" : "btn-primary"}`} disabled={busy || permission === "unsupported"} onClick={subscribed ? disable : enable}>{busy ? <LoaderCircle className="spin" size={15} /> : subscribed ? <BellOff size={15} /> : <Bell size={15} />}{busy ? "لحظة…" : subscribed ? "إيقاف إشعارات هذا الجهاز" : "تفعيل إشعارات هذا الجهاز"}{subscribed && <Check size={14} />}</button>}
  </div>;
}
