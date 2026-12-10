"use client";
import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * prefers-reduced-motion, but `false` until mounted. The server can't know the user's setting, so reading it
 * during the first render makes server and client HTML differ (a hydration mismatch). After mount it is accurate.
 */
export function useReducedMotionSafe() {
  const prefers = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted && !!prefers;
}
