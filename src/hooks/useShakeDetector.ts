"use client";

import { useEffect, useRef } from "react";

interface UseShakeDetectorOptions {
  enabled: boolean;
  threshold?: number;
  cooldownMs?: number;
  onShake: () => void;
}

/**
 * Detects a deliberate phone shake gesture via DeviceMotionEvent (mobile sensors),
 * inspired by mobile shake-to-report quick sheets.
 */
export function useShakeDetector({
  enabled,
  threshold = 22,
  cooldownMs = 3000,
  onShake,
}: UseShakeDetectorOptions) {
  const lastTriggerRef = useRef<number>(0);
  const lastSampleRef = useRef<{ x: number; y: number; z: number } | null>(null);
  const onShakeRef = useRef(onShake);

  useEffect(() => {
    onShakeRef.current = onShake;
  }, [onShake]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined" || !("DeviceMotionEvent" in window)) {
      return;
    }

    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity || event.acceleration;
      if (!acc) return;

      const x = acc.x ?? 0;
      const y = acc.y ?? 0;
      const z = acc.z ?? 0;

      if (!lastSampleRef.current) {
        lastSampleRef.current = { x, y, z };
        return;
      }

      const delta =
        Math.abs(x - lastSampleRef.current.x) +
        Math.abs(y - lastSampleRef.current.y) +
        Math.abs(z - lastSampleRef.current.z);

      lastSampleRef.current = { x, y, z };

      const now = Date.now();
      if (delta > threshold && now - lastTriggerRef.current > cooldownMs) {
        lastTriggerRef.current = now;
        onShakeRef.current();
      }
    };

    window.addEventListener("devicemotion", handleMotion);
    return () => window.removeEventListener("devicemotion", handleMotion);
  }, [enabled, threshold, cooldownMs]);
}
