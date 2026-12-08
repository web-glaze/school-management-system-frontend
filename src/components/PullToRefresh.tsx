"use client";

import { useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";

export default function PullToRefresh() {
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const startY = useRef(0);
  const pulling = useRef(false);
  const threshold = 90;
  const maxPull = 120;

  useEffect(() => {
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") {
      return;
    }

    const handleTouchStart = (event: TouchEvent) => {
      if (window.scrollY > 0 || refreshing) return;

      startY.current = event.touches[0].clientY;
      pulling.current = true;
      setIsDragging(true);
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!pulling.current || refreshing) return;

      const distance = event.touches[0].clientY - startY.current;

      if (distance > 0 && window.scrollY <= 0) {
        event.preventDefault();
        setPullDistance(Math.min(distance * 0.5, maxPull));
      } else {
        pulling.current = false;
        setPullDistance(0);
      }
    };

    const handleTouchEnd = () => {
      setIsDragging(false);

      if (!pulling.current) return;

      pulling.current = false;

      if (pullDistance >= threshold) {
        setRefreshing(true);
        setPullDistance(threshold);
        window.location.reload();
      } else {
        setPullDistance(0);
      }
    };

    window.addEventListener("touchstart", handleTouchStart, {
      passive: true,
    });
    window.addEventListener("touchmove", handleTouchMove, {
      passive: false,
    });
    window.addEventListener("touchend", handleTouchEnd);

    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [pullDistance, refreshing]);

  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed left-0 top-0 z-9999 flex w-full justify-center"
      style={{
        transform: `translateY(${pullDistance > 0 ? pullDistance - 45 : -55}px)`,
        opacity: pullDistance > 0 || refreshing ? 1 : 0,
        transition: isDragging ? "none" : "transform 200ms, opacity 200ms",
      }}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white shadow-md">
        <svg className={`h-6 w-6 text-emerald-600 ${refreshing ? "animate-spin" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <path d="M20 11a8 8 0 0 0-14.9-3L3 11" />
          <path d="M3 4v7h7" />
          <path d="M4 13a8 8 0 0 0 14.9 3L21 13" />
          <path d="M21 20v-7h-7" />
        </svg>
      </div>
    </div>
  );
}
