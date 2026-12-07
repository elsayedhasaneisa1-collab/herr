"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type PwaContextValue = { canInstall: boolean; installed: boolean; ios: boolean; promptInstall: () => Promise<boolean> };
const PwaContext = createContext<PwaContextValue>({ canInstall: false, installed: false, ios: false, promptInstall: async () => false });

export function usePwaInstall() {
  return useContext(PwaContext);
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const onPrompt = (event: Event) => { event.preventDefault(); setDeferred(event as BeforeInstallPromptEvent); };
    const onInstalled = () => { setInstalled(true); setDeferred(null); toast.success("أصبحت سيرتنا على شاشتك الرئيسية."); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    const onOffline = () => toast("أنت الآن دون اتصال", { description: "يمكنك قراءة الصفحات المحفوظة على هذا الجهاز. ستعود التفاعلات عند الاتصال." });
    const onOnline = () => toast.success("عاد الاتصال", { description: "يمكنك متابعة إدارة الأرشيف الآن." });
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").then((registration) => {
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          worker?.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              toast("يتوفر تحديث لسيرتنا", { duration: 12000, action: { label: "تحديث", onClick: () => { worker.postMessage({ type: "SKIP_WAITING" }); window.location.reload(); } } });
            }
          });
        });
      }).catch(() => undefined);
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferred) return false;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === "accepted") setDeferred(null);
    return choice.outcome === "accepted";
  }, [deferred]);

  const value = useMemo(() => ({ canInstall: Boolean(deferred), installed, ios, promptInstall }), [deferred, installed, ios, promptInstall]);
  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}
