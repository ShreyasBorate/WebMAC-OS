"use client";

/**
 * TransitionLayer — DOM anchor only.
 *
 * This div is the portal target for maximize/unmaximize transition animations
 * rendered by Window.tsx. All logic lives in the inlined TransitionEffect
 * inside Window.tsx. No state, no event listeners, no completion chain here.
 */
export default function TransitionLayer() {
  return (
    <div
      id="transition-root"
      className="fixed inset-0 pointer-events-none z-[10000]"
    />
  );
}
