"use client";

import { useEffect } from "react";
import { SplashScreen } from "@capacitor/splash-screen";
import { Capacitor } from "@capacitor/core";

export default function SplashScreenController() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const handleAppReady = () => {
      SplashScreen.hide({ fadeOutDuration: 300 });
    };

    const timer = window.setTimeout(handleAppReady, 5000);

    return () => window.clearTimeout(timer);
  }, []);

  return null;
}