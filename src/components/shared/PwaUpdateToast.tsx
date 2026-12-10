"use client";

import { useEffect, useRef, useState } from "react";
import { RefreshCw, X } from "lucide-react";
import { useTranslations } from "next-intl";

interface SerwistLifecycleEvent {
  sw?: ServiceWorker;
}

interface SerwistWindowInstance {
  addEventListener: (
    type: string,
    listener: (event: SerwistLifecycleEvent) => void
  ) => void;
  removeEventListener: (
    type: string,
    listener: (event: SerwistLifecycleEvent) => void
  ) => void;
  messageSkipWaiting: () => void;
}

function getWindowSerwist(): SerwistWindowInstance | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as Window & { serwist?: SerwistWindowInstance }).serwist;
}

export function PwaUpdateToast() {
  const t = useTranslations("PwaUpdate");
  const [hasWaitingUpdate, setHasWaitingUpdate] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [isReloading, setIsReloading] = useState(false);
  const waitingWorkerRef = useRef<ServiceWorker | null>(null);
  const shouldReloadRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    let isActive = true;
    let registrationRef: ServiceWorkerRegistration | null = null;
    let trackedInstalling: ServiceWorker | null = null;

    const markUpdateAvailable = (worker: ServiceWorker | null) => {
      if (!isActive) return;
      if (worker) {
        waitingWorkerRef.current = worker;
      }
      setDismissed(false);
      setHasWaitingUpdate(true);
    };

    const handleControllerChange = () => {
      if (shouldReloadRef.current) {
        shouldReloadRef.current = false;
        window.location.reload();
      }
    };

    navigator.serviceWorker.addEventListener(
      "controllerchange",
      handleControllerChange
    );

    const serwist = getWindowSerwist();
    const handleSerwistWaiting = (event: SerwistLifecycleEvent) => {
      markUpdateAvailable(event.sw ?? null);
    };
    const handleSerwistControlling = () => {
      handleControllerChange();
    };

    if (serwist) {
      serwist.addEventListener("waiting", handleSerwistWaiting);
      serwist.addEventListener("controlling", handleSerwistControlling);
    }

    const handleStateChange = () => {
      if (
        trackedInstalling &&
        trackedInstalling.state === "installed" &&
        navigator.serviceWorker.controller
      ) {
        markUpdateAvailable(trackedInstalling);
      }
    };

    const handleUpdateFound = () => {
      if (!registrationRef?.installing) return;
      if (trackedInstalling) {
        trackedInstalling.removeEventListener("statechange", handleStateChange);
      }
      trackedInstalling = registrationRef.installing;
      trackedInstalling.addEventListener("statechange", handleStateChange);
    };

    void navigator.serviceWorker
      .getRegistration()
      .then((registration) => {
        if (!isActive || !registration) return;
        registrationRef = registration;

        if (registration.waiting) {
          markUpdateAvailable(registration.waiting);
        }

        registration.addEventListener("updatefound", handleUpdateFound);
      })
      .catch(() => {
        // Ignore if service workers are unavailable in this context
      });

    return () => {
      isActive = false;
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        handleControllerChange
      );
      if (serwist) {
        serwist.removeEventListener("waiting", handleSerwistWaiting);
        serwist.removeEventListener("controlling", handleSerwistControlling);
      }
      if (registrationRef) {
        registrationRef.removeEventListener("updatefound", handleUpdateFound);
      }
      if (trackedInstalling) {
        trackedInstalling.removeEventListener("statechange", handleStateChange);
      }
    };
  }, []);

  const handleReload = () => {
    setIsReloading(true);
    shouldReloadRef.current = true;

    const serwist = getWindowSerwist();
    if (serwist) {
      serwist.messageSkipWaiting();
    } else if (waitingWorkerRef.current) {
      waitingWorkerRef.current.postMessage({ type: "SKIP_WAITING" });
    } else if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.getRegistration().then((registration) => {
        registration?.waiting?.postMessage({ type: "SKIP_WAITING" });
      });
    }

    // Fallback reload if controllerchange does not fire promptly
    window.setTimeout(() => {
      if (shouldReloadRef.current) {
        shouldReloadRef.current = false;
        window.location.reload();
      }
    }, 1500);
  };

  if (!hasWaitingUpdate || dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed end-4 bottom-4 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-sky-200 bg-white/95 px-4 py-3 shadow-xl backdrop-blur-md dark:border-sky-800/80 dark:bg-slate-900/95"
    >
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300">
        <RefreshCw
          className={`h-4 w-4 ${isReloading ? "animate-spin" : ""}`}
          aria-hidden="true"
        />
      </div>

      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
        {t("message")}
      </p>

      <div className="ms-auto flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={handleReload}
          disabled={isReloading}
          className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-sky-700 disabled:opacity-60 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
        >
          {t("reload")}
        </button>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label={t("dismiss")}
          className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
