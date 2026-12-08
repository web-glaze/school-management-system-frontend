
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";

type RelatedAppNavigator = Navigator & {
  getInstalledRelatedApps?: () => Promise<
    Array<{ id?: string; platform?: string }>
  >;
};

export default function InstallAppButton() {
  const pathname = usePathname();
  const [isAndroidBrowser, setIsAndroidBrowser] = useState(false);
  const [hideButton, setHideButton] = useState(false);

  const checkInstalled = useCallback(async () => {
    if (Capacitor.isNativePlatform()) {
      setHideButton(true);
      return;
    }

    try {
      const nav = navigator as RelatedAppNavigator;

      if (!nav.getInstalledRelatedApps) return;

      const apps = await nav.getInstalledRelatedApps();

      setHideButton(
        apps.some((app) => app.id === "com.ecoleglobale.erp")
      );
    } catch {
      // Keep the button visible if detection is unavailable.
    }
  }, []);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;

    const isAndroid = /Android/i.test(navigator.userAgent);
    setIsAndroidBrowser(isAndroid);

    if (!isAndroid) return;

    checkInstalled();

    window.addEventListener("focus", checkInstalled);
    window.addEventListener("pageshow", checkInstalled);

    return () => {
      window.removeEventListener("focus", checkInstalled);
      window.removeEventListener("pageshow", checkInstalled);
    };
  }, [checkInstalled]);

  if (!isAndroidBrowser || hideButton || pathname === "/install") {
    return null;
  }

  return (
    <Link
      href={`/install?returnTo=${encodeURIComponent(pathname)}`}
      className="fixed bottom-5 right-4 z-[100] flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-lg transition hover:bg-slate-50"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5 text-green-600"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M6.1 6.1 4.7 3.7a.5.5 0 0 1 .87-.5L7 5.7a9 9 0 0 1 10 0l1.43-2.5a.5.5 0 1 1 .87.5L17.9 6.1A8 8 0 0 1 21 12H3a8 8 0 0 1 3.1-5.9ZM7 9a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm10 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2ZM3 13h18v5a2 2 0 0 1-2 2h-1v2a1 1 0 0 1-2 0v-2H8v2a1 1 0 0 1-2 0v-2H5a2 2 0 0 1-2-2v-5Z" />
      </svg>
      Install App
    </Link>
  );
}
