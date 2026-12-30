export function registerChessMettleServiceWorker() {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
  window.addEventListener(
    "load",
    () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((registration) => {
          const signalWaiting = () => {
            if (registration.waiting)
              window.dispatchEvent(
                new CustomEvent("chessanvil:pwa-update-ready"),
              );
          };
          signalWaiting();
          registration.addEventListener("updatefound", () => {
            const worker = registration.installing;
            if (!worker) return;
            worker.addEventListener("statechange", () => {
              if (
                worker.state === "installed" &&
                navigator.serviceWorker.controller
              )
                signalWaiting();
            });
          });
          const activateWaiting = () => {
            if (!registration.waiting) return;
            navigator.serviceWorker.addEventListener(
              "controllerchange",
              () => window.location.reload(),
              { once: true },
            );
            registration.waiting.postMessage({ type: "SKIP_WAITING" });
          };
          window.addEventListener(
            "chessanvil:pwa-activate-update",
            activateWaiting,
          );
        })
        .catch(() => {
          // PWA support is optional. A failed registration must not block chess use.
        });
    },
    { once: true },
  );
}
