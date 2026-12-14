"use client";

import { useSyncExternalStore } from "react";
import { isDemoMode } from "./app-mode";

const subscribe = () => () => {};

/**
 * Whether this page runs the demo. The server cannot know (the choice is a
 * cookie read in the browser), so it renders "no" and the client corrects it
 * right after hydration, without a mismatch error.
 */
export function useDemoMode(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => isDemoMode(),
    () => false,
  );
}
