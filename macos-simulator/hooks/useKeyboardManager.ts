import { useEffect } from 'react';
import { useWindowStore } from '../store/useWindowStore';

type KeyHandler = (e: KeyboardEvent) => void;

class KeyboardArbitrator {
  private static instance: KeyboardArbitrator;
  private handlers: Record<string, KeyHandler> = {};

  private constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.handleKeyDown, true); // Capture phase to intercept early
    }
  }

  public static getInstance(): KeyboardArbitrator {
    if (!KeyboardArbitrator.instance) {
      KeyboardArbitrator.instance = new KeyboardArbitrator();
    }
    return KeyboardArbitrator.instance;
  }

  public register(id: string, handler: KeyHandler) {
    this.handlers[id] = handler;
  }

  public unregister(id: string) {
    delete this.handlers[id];
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    const state = useWindowStore.getState();
    
    // 1. Strict Priority: Spotlight
    if (state.isSpotlightOpen) {
      // Spotlight naturally handles events via its DOM input focus.
      // We explicitly DO NOT dispatch to other apps.
      return;
    }

    // 2. Focused window app gets the event. Window IDs are instance IDs,
    // so route through the window record instead of comparing to an app ID.
    const focusedWindow = state.windows.find(w => w.id === state.focusedWindowId);
    const focusedApp = focusedWindow?.app;
    if (focusedApp && this.handlers[focusedApp]) {
      this.handlers[focusedApp](e);
      return;
    }

    // Future apps can be added here
  }
}

export function useKeyboardManager(appId: string, handler: KeyHandler) {
  useEffect(() => {
    const arbitrator = KeyboardArbitrator.getInstance();
    arbitrator.register(appId, handler);
    return () => arbitrator.unregister(appId);
  }, [appId, handler]);
}
