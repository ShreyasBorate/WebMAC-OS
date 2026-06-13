"use client";

/**
 * GenieLayer — DOM anchor only.
 *
 * This div is the portal target for Genie animations rendered by Window.tsx.
 * All animation logic lives in Window.tsx (via ReactDOM.createPortal) and
 * GenieEffect.tsx. There is no state, no event listeners, no completion chain here.
 */
export default function GenieLayer() {
  return (
    <div
      id="genie-root"
      className="fixed inset-0 pointer-events-none z-[10000]"
    />
  );
}
