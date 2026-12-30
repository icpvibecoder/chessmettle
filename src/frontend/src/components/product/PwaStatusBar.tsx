import { Button } from "@/components/ui/button";
import { useProductLocale } from "@/i18n/product-ui";
import { Download, RefreshCw, WifiOff, X } from "lucide-react";
import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

const COPY = {
  en: {
    offline:
      "Offline mode — cached public assets may still work; account sync, ads and uncached pages need a connection.",
    install: "Install ChessMettle for a faster app-like launch.",
    update: "A newer ChessMettle build is ready.",
    installButton: "Install",
    updateButton: "Update",
    dismiss: "Dismiss",
  },
  fr: {
    offline:
      "Mode hors ligne — les éléments publics en cache peuvent fonctionner; la synchronisation et les pages non mises en cache nécessitent une connexion.",
    install:
      "Installez ChessMettle pour un démarrage plus rapide comme une application.",
    update: "Une version plus récente de ChessMettle est prête.",
    installButton: "Installer",
    updateButton: "Mettre à jour",
    dismiss: "Fermer",
  },
  ru: {
    offline:
      "Офлайн-режим — публичные кешированные ресурсы могут работать; синхронизация и некешированные страницы требуют соединения.",
    install: "Установите ChessMettle для быстрого запуска как приложения.",
    update: "Доступна новая версия ChessMettle.",
    installButton: "Установить",
    updateButton: "Обновить",
    dismiss: "Закрыть",
  },
  "zh-hans": {
    offline:
      "离线模式——已缓存的公开资源仍可能可用；账户同步、广告和未缓存页面需要联网。",
    install: "安装 ChessMettle，可像应用一样更快启动。",
    update: "新版 ChessMettle 已准备就绪。",
    installButton: "安装",
    updateButton: "更新",
    dismiss: "关闭",
  },
} as const;

export function PwaStatusBar() {
  const locale = useProductLocale();
  const copy = COPY[locale];
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(
    null,
  );
  const [updateReady, setUpdateReady] = useState(false);
  const [dismissInstall, setDismissInstall] = useState(false);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    const onInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
      setDismissInstall(false);
    };
    const onUpdate = () => setUpdateReady(true);
    const onInstalled = () => setInstallPrompt(null);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("beforeinstallprompt", onInstall);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("chessanvil:pwa-update-ready", onUpdate);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onInstall);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("chessanvil:pwa-update-ready", onUpdate);
    };
  }, []);

  const install = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice.catch(() => ({
      outcome: "dismissed" as const,
      platform: "unknown",
    }));
    setInstallPrompt(null);
  };

  const activateUpdate = () => {
    window.dispatchEvent(new CustomEvent("chessanvil:pwa-activate-update"));
  };

  const mode = !online
    ? "offline"
    : updateReady
      ? "update"
      : installPrompt && !dismissInstall
        ? "install"
        : null;
  if (!mode) return null;

  return (
    <aside
      className="border-b border-border bg-secondary/80"
      aria-live="polite"
      data-ocid={`pwa.${mode}_banner`}
    >
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-3 py-2 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          {mode === "offline" ? (
            <WifiOff
              className="h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
          ) : mode === "update" ? (
            <RefreshCw
              className="h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
          ) : (
            <Download
              className="h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
          )}
          <span>{copy[mode]}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {mode === "install" ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 rounded-sm font-mono text-[0.625rem] uppercase"
              onClick={() => void install()}
            >
              {copy.installButton}
            </Button>
          ) : null}
          {mode === "update" ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 rounded-sm font-mono text-[0.625rem] uppercase"
              onClick={activateUpdate}
            >
              {copy.updateButton}
            </Button>
          ) : null}
          {mode === "install" ? (
            <button
              type="button"
              className="p-1 text-muted-foreground hover:text-foreground"
              aria-label={copy.dismiss}
              onClick={() => setDismissInstall(true)}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
