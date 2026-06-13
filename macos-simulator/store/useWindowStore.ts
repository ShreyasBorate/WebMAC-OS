import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  centerWindowBounds,
  clampWindowBounds,
  getWindowMinimumSize,
  getWorkspaceBounds,
  isWindowResizeLocked,
  type WindowBounds,
} from '../utils/windowGeometry';

// ── Types ──────────────────────────────────────────────────────────────

export type CalcMode = 'basic' | 'scientific' | 'graph' | 'convert';

export type AnimationState =
  | 'idle'
  | 'minimizing'
  | 'restoring'
  | 'maximizing'
  | 'unmaximizing';

export type WindowState = {
  id: string;
  app: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  minimized: boolean;
  fullscreen: boolean;
  focused: boolean;
  originPos?: { x: number; y: number };
  lastBounds?: { x: number; y: number; width: number; height: number };
  /** Single animation state — replaces isGenieAnimating */
  animationState: AnimationState;
};

type WindowStore = {
  windows: WindowState[];
  zCounter: number;
  isBooting: boolean;
  isShuttingDown: boolean;
  focusedWindowId: string | null;

  // Spotlight State
  isSpotlightOpen: boolean;
  spotlightQuery: string;

  // Theme System
  theme: 'dark' | 'light';
  accentColor: string;
  isDockAutoHide: boolean;
  hasHydrated: boolean;

  // Actions
  setTheme: (theme: 'dark' | 'light') => void;
  setAccentColor: (color: string) => void;
  setDockAutoHide: (val: boolean) => void;
  setHasHydrated: (val: boolean) => void;
  setIsBooting: (val: boolean) => void;
  setIsShuttingDown: (val: boolean) => void;
  setSpotlightOpen: (val: boolean) => void;
  setSpotlightQuery: (val: string) => void;
  resetSimulator: () => void;

  // Calculator State
  calcMode: CalcMode;
  setCalcMode: (mode: CalcMode) => void;
  calculatorValue: string | null;
  setCalculatorValue: (val: string | null) => void;

  openWindow: (app: string, title: string, originPos?: { x: number; y: number }) => void;
  closeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  clearFocus: () => void;

  /** Begins minimize animation — sets animationState:'minimizing'. minimized stays false. */
  minimizeWindow: (id: string) => void;
  /** Called when minimize animation completes — sets minimized:true, animationState:'idle'. */
  commitMinimize: (id: string) => void;

  /** Begins restore animation — sets animationState:'restoring'. minimized stays TRUE. */
  restoreWindow: (id: string) => void;
  /** Called when restore animation completes — sets minimized:false, animationState:'idle'. */
  commitRestore: (id: string) => void;

  /** Begins maximize animation — updates geometry to fullscreen, animationState:'maximizing'. */
  startMaximize: (id: string) => void;
  /** Called when maximize animation completes — sets animationState:'idle'. */
  commitMaximize: (id: string) => void;

  /** Begins unmaximize animation — restores lastBounds geometry, animationState:'unmaximizing'. */
  startUnmaximize: (id: string) => void;
  /** Called when unmaximize animation completes — sets animationState:'idle'. */
  commitUnmaximize: (id: string) => void;

  updatePosition: (id: string, x: number, y: number) => void;
  updateSize: (id: string, width: number, height: number) => void;
};

function boundsOf(w: WindowState): WindowBounds {
  return { x: w.x, y: w.y, width: w.width, height: w.height };
}

function sanitizeWindowForPersist(w: WindowState): WindowState {
  return { ...w, animationState: 'idle' };
}

// ── Default dimensions per app ──────────────────────────────────────────

const APP_DEFAULTS: Record<string, { width: number; height: number }> = {
  finder:     { width: 860, height: 540 },
  safari:     { width: 900, height: 560 },
  notes:      { width: 780, height: 520 },
  calculator: { width: 320, height: 480 },
  clock:      { width: 640, height: 540 },
  settings:   { width: 800, height: 600 },
};

const DEFAULT_SIZE = { width: 800, height: 500 };

// ── Store ──────────────────────────────────────────────────────────────

let LOCK = false;

export const useWindowStore = create<WindowStore>()(
  persist(
    (set, get) => {
      const guardedSet = (fn: (state: WindowStore) => Partial<WindowStore>) =>
        set((state) => {
          if (LOCK) return state;
          LOCK = true;
          try {
            return fn(state);
          } finally {
            LOCK = false;
          }
        });

      return {
        windows: [],
        zCounter: 1000,
        isBooting: true,
        isShuttingDown: false,
        focusedWindowId: null,
        isSpotlightOpen: false,
        spotlightQuery: '',
        theme: 'dark',
        accentColor: 'orange',
        isDockAutoHide: true,
        hasHydrated: false,
        calcMode: 'basic',
        calculatorValue: null,

        setIsBooting: (val) => {
          if (get().isBooting === val) return;
          set({ isBooting: val });
        },

        setIsShuttingDown: (val) => set({ isShuttingDown: val }),
        setTheme: (theme) => set({ theme }),
        setAccentColor: (color) => set({ accentColor: color }),
        setDockAutoHide: (val) => set((state) => {
          const workspace = getWorkspaceBounds({ isDockAutoHide: val });
          return {
            isDockAutoHide: val,
            windows: state.windows.map((w) => {
              if (!w.fullscreen) return w;
              return { ...w, ...workspace };
            }),
          };
        }),
        setHasHydrated: (val) => set({ hasHydrated: val }),
        setSpotlightOpen: (val) => set({ isSpotlightOpen: val }),
        setSpotlightQuery: (val) => set({ spotlightQuery: val }),
        setCalcMode: (mode) => set((state) => {
          const workspace = getWorkspaceBounds({ isDockAutoHide: state.isDockAutoHide });
          return {
            calcMode: mode,
            windows: state.windows.map((w) => {
              if (w.app !== 'calculator') return w;
              const minSize = getWindowMinimumSize(w.app, mode);
              const nextBounds = isWindowResizeLocked(w.app, mode)
                ? { ...boundsOf(w), ...minSize }
                : {
                    ...boundsOf(w),
                    width: Math.max(w.width, minSize.width),
                    height: Math.max(w.height, minSize.height),
                  };
              return {
                ...w,
                ...clampWindowBounds(nextBounds, workspace, minSize),
                fullscreen: false,
                lastBounds: undefined,
              };
            }),
          };
        }),
        setCalculatorValue: (val) => set({ calculatorValue: val }),

        resetSimulator: () => {
          if (get().isBooting) return;
          set({
            windows: [],
            zCounter: 10,
            isBooting: true,
            isShuttingDown: false,
            isSpotlightOpen: false,
            spotlightQuery: '',
          });
        },

        openWindow: (app, title, originPos) => {
          const { isBooting, isShuttingDown } = get();
          if (isBooting || isShuttingDown) return;

          guardedSet((state) => {
            const existing = state.windows.find((w) => w.app === app);
            if (existing) {
              const nextZ = state.zCounter + 1;
              return {
                zCounter: nextZ,
                focusedWindowId: existing.id,
                windows: state.windows.map((w) =>
                  w.id === existing.id
                    ? { ...w, minimized: false, focused: true, zIndex: nextZ, originPos: originPos ?? w.originPos }
                    : { ...w, focused: false }
                ),
              };
            }

            const nextZ = state.zCounter + 1;
            const dims = APP_DEFAULTS[app] ?? DEFAULT_SIZE;
            const workspace = getWorkspaceBounds({ isDockAutoHide: state.isDockAutoHide });
            const bounds = centerWindowBounds(dims, workspace);

            const newWindow: WindowState = {
              id: `${app}-${Date.now()}`,
              app,
              title,
              ...bounds,
              zIndex: nextZ,
              minimized: false,
              fullscreen: false,
              focused: true,
              originPos,
              animationState: 'idle',
            };

            return {
              zCounter: nextZ,
              focusedWindowId: newWindow.id,
              windows: [
                ...state.windows.map((w) => ({ ...w, focused: false })),
                newWindow,
              ],
            };
          });
        },

        closeWindow: (id) => {
          guardedSet((state) => {
            const remaining = state.windows.filter((w) => w.id !== id);
            const nextFocusedId =
              state.focusedWindowId === id
                ? remaining.reduce<WindowState | null>(
                    (top, win) => (!top || win.zIndex > top.zIndex ? win : top),
                    null
                  )?.id ?? null
                : state.focusedWindowId;

            return {
              focusedWindowId: nextFocusedId,
              windows: remaining.map((w) => ({ ...w, focused: w.id === nextFocusedId })),
            };
          });
        },

        focusWindow: (id) => {
          guardedSet((state) => {
            const target = state.windows.find((w) => w.id === id);
            if (!target || target.focused) return {};
            const nextZ = state.zCounter + 1;
            return {
              zCounter: nextZ,
              focusedWindowId: id,
              windows: state.windows.map((w) =>
                w.id === id
                  ? { ...w, focused: true, zIndex: nextZ }
                  : { ...w, focused: false }
              ),
            };
          });
        },

        clearFocus: () => {
          guardedSet((state) => ({
            focusedWindowId: null,
            windows: state.windows.map((w) => ({ ...w, focused: false })),
          }));
        },

        // ── Minimize ────────────────────────────────────────────────────

        minimizeWindow: (id) => {
          console.log(`[STORE LOG] minimizeWindow called for: ${id}`);
          guardedSet((state) => {
            const target = state.windows.find((w) => w.id === id);
            console.log(`[STORE LOG] minimizeWindow target:`, target ? { id: target.id, minimized: target.minimized, animationState: target.animationState } : 'null');
            // Guard: already minimized or animation in progress
            if (!target || target.minimized || target.animationState !== 'idle') {
              console.warn(`[STORE LOG] minimizeWindow guard triggered! Target not eligible.`);
              return {};
            }
            console.log(`[STORE LOG] minimizeWindow transition: animationState -> minimizing`);
            return {
              focusedWindowId: state.focusedWindowId === id ? null : state.focusedWindowId,
              windows: state.windows.map((w) =>
                w.id === id
                  ? { ...w, animationState: 'minimizing' as AnimationState, focused: false }
                  : w
              ),
            };
          });
        },

        commitMinimize: (id) => {
          console.log(`[STORE LOG] commitMinimize called for: ${id}`);
          guardedSet((state) => {
            const target = state.windows.find((w) => w.id === id);
            console.log(`[STORE LOG] commitMinimize target state:`, target ? { id: target.id, minimized: target.minimized, animationState: target.animationState } : 'null');
            console.log(`[STORE LOG] commitMinimize transition: minimized -> true, animationState -> idle`);
            return {
              windows: state.windows.map((w) =>
                w.id === id
                  ? { ...w, minimized: true, animationState: 'idle' as AnimationState }
                  : w
              ),
            };
          });
        },

        // ── Restore ─────────────────────────────────────────────────────

        restoreWindow: (id) => {
          console.log(`[STORE LOG] restoreWindow called for: ${id}`);
          guardedSet((state) => {
            const target = state.windows.find((w) => w.id === id);
            console.log(`[STORE LOG] restoreWindow target:`, target ? { id: target.id, minimized: target.minimized, animationState: target.animationState } : 'null');
            // Guard: not minimized or animation in progress
            if (!target || !target.minimized || target.animationState !== 'idle') {
              console.warn(`[STORE LOG] restoreWindow guard triggered! Target not eligible.`);
              return {};
            }
            const nextZ = state.zCounter + 1;
            console.log(`[STORE LOG] restoreWindow transition: animationState -> restoring, minimized remains true`);
            return {
              zCounter: nextZ,
              focusedWindowId: id,
              // NOTE: minimized stays TRUE — commitRestore sets it false
              windows: state.windows.map((w) =>
                w.id === id
                  ? {
                      ...w,
                      animationState: 'restoring' as AnimationState,
                      focused: true,
                      zIndex: nextZ,
                      // minimized deliberately not changed here
                    }
                  : { ...w, focused: false }
              ),
            };
          });
        },

        commitRestore: (id) => {
          console.log(`[STORE LOG] commitRestore called for: ${id}`);
          guardedSet((state) => {
            const target = state.windows.find((w) => w.id === id);
            console.log(`[STORE LOG] commitRestore target state:`, target ? { id: target.id, minimized: target.minimized, animationState: target.animationState } : 'null');
            console.log(`[STORE LOG] commitRestore transition: minimized -> false, animationState -> idle`);
            return {
              windows: state.windows.map((w) =>
                w.id === id
                  ? { ...w, minimized: false, animationState: 'idle' as AnimationState }
                  : w
              ),
            };
          });
        },

        // ── Maximize ────────────────────────────────────────────────────

        startMaximize: (id) => {
          guardedSet((state) => {
            const target = state.windows.find((w) => w.id === id);
            if (!target || target.fullscreen || target.animationState !== 'idle') return {};
            if (target.app === 'calculator') return {};

            const workspace = getWorkspaceBounds({ isDockAutoHide: state.isDockAutoHide });
            const minSize = getWindowMinimumSize(target.app, state.calcMode);

            return {
              windows: state.windows.map((w) =>
                w.id === id
                  ? {
                      ...w,
                      // Save current bounds for unmaximize
                      lastBounds: boundsOf(w),
                      // Apply fullscreen geometry immediately
                      ...workspace,
                      fullscreen: true,
                      animationState: 'maximizing' as AnimationState,
                    }
                  : w
              ),
            };
          });
        },

        commitMaximize: (id) => {
          guardedSet((state) => ({
            windows: state.windows.map((w) =>
              w.id === id ? { ...w, animationState: 'idle' as AnimationState } : w
            ),
          }));
        },

        startUnmaximize: (id) => {
          guardedSet((state) => {
            const target = state.windows.find((w) => w.id === id);
            if (!target || !target.fullscreen || target.animationState !== 'idle') return {};
            if (target.app === 'calculator') return {};

            const workspace = getWorkspaceBounds({ isDockAutoHide: state.isDockAutoHide });
            const minSize = getWindowMinimumSize(target.app, state.calcMode);
            const bounds = target.lastBounds
              ? clampWindowBounds(target.lastBounds, workspace, minSize)
              : clampWindowBounds(boundsOf(target), workspace, minSize);

            return {
              windows: state.windows.map((w) =>
                w.id === id
                  ? {
                      ...w,
                      ...bounds,
                      fullscreen: false,
                      lastBounds: undefined,
                      animationState: 'unmaximizing' as AnimationState,
                    }
                  : w
              ),
            };
          });
        },

        commitUnmaximize: (id) => {
          guardedSet((state) => ({
            windows: state.windows.map((w) =>
              w.id === id ? { ...w, animationState: 'idle' as AnimationState } : w
            ),
          }));
        },

        // ── Geometry ────────────────────────────────────────────────────

        updatePosition: (id, x, y) => {
          set((state) => ({
            windows: state.windows.map((w) => {
              if (w.id !== id || w.fullscreen) return w;
              const workspace = getWorkspaceBounds({ isDockAutoHide: state.isDockAutoHide });
              const minSize = getWindowMinimumSize(w.app, state.calcMode);
              const bounds = clampWindowBounds({ ...boundsOf(w), x, y }, workspace, minSize);
              return { ...w, x: bounds.x, y: bounds.y };
            }),
          }));
        },

        updateSize: (id, width, height) => {
          set((state) => ({
            windows: state.windows.map((w) => {
              if (w.id !== id || w.fullscreen) return w;
              const workspace = getWorkspaceBounds({ isDockAutoHide: state.isDockAutoHide });
              const minSize = getWindowMinimumSize(w.app, state.calcMode);
              const nextBounds = isWindowResizeLocked(w.app, state.calcMode)
                ? { ...boundsOf(w), ...minSize }
                : { ...boundsOf(w), width, height };
              const bounds = clampWindowBounds(nextBounds, workspace, minSize);
              return { ...w, ...bounds };
            }),
          }));
        },
      };
    },
    {
      name: 'os-state',
      partialize: (state) => ({
        windows: state.windows.map(sanitizeWindowForPersist),
        calcMode: state.calcMode,
        theme: state.theme,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
