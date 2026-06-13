export type WindowBounds = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type DockIconBounds = {
  left: number;
  top: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
};

type CalcModeLike = "basic" | "scientific" | "graph" | "convert";

type WorkspaceOptions = {
  isDockAutoHide?: boolean;
  viewportWidth?: number;
  viewportHeight?: number;
  margin?: number;
};

export const MENU_BAR_HEIGHT = 30;
export const DOCK_RESERVED_HEIGHT = 80;
export const WORKSPACE_MARGIN = 8;

export function getWorkspaceBounds(options: WorkspaceOptions = {}): WindowBounds {
  const viewportWidth =
    options.viewportWidth ?? (typeof window === "undefined" ? 1440 : window.innerWidth);
  const viewportHeight =
    options.viewportHeight ?? (typeof window === "undefined" ? 900 : window.innerHeight);
  const margin = options.margin ?? WORKSPACE_MARGIN;
  const dockInset = options.isDockAutoHide ? margin : DOCK_RESERVED_HEIGHT + margin;
  const x = margin;
  const y = MENU_BAR_HEIGHT + margin;
  const width = Math.max(0, viewportWidth - margin * 2);
  const height = Math.max(0, viewportHeight - y - dockInset);

  return { x, y, width, height };
}

export function getWindowMinimumSize(app: string, calcMode?: CalcModeLike) {
  if (app === "calculator") {
    if (calcMode === "scientific") return { width: 700, height: 480 };
    if (calcMode === "graph") return { width: 760, height: 700 };
    if (calcMode === "convert") return { width: 360, height: 540 };
    return { width: 320, height: 480 };
  }

  if (app === "clock") return { width: 560, height: 500 };

  return { width: 400, height: 280 };
}

export function isWindowResizeLocked(app: string, calcMode?: CalcModeLike) {
  return app === "calculator" && calcMode === "basic";
}

export function clampWindowBounds(
  bounds: WindowBounds,
  workspace: WindowBounds,
  minimumSize = { width: 400, height: 280 }
): WindowBounds {
  const width = Math.min(Math.max(bounds.width, minimumSize.width), workspace.width || bounds.width);
  const height = Math.min(Math.max(bounds.height, minimumSize.height), workspace.height || bounds.height);
  const maxX = workspace.x + Math.max(0, workspace.width - width);
  const maxY = workspace.y + Math.max(0, workspace.height - height);
  const x = clamp(bounds.x, workspace.x, maxX);
  const y = clamp(bounds.y, workspace.y, maxY);

  return { x, y, width, height };
}

export function centerWindowBounds(
  size: Pick<WindowBounds, "width" | "height">,
  workspace: WindowBounds
): WindowBounds {
  return clampWindowBounds(
    {
      x: workspace.x + (workspace.width - size.width) / 2,
      y: workspace.y + (workspace.height - size.height) / 2,
      width: size.width,
      height: size.height,
    },
    workspace,
    size
  );
}

export function getDockFallbackTarget(): DockIconBounds {
  const width = 48;
  const height = 48;
  const centerX = typeof window === "undefined" ? 720 : window.innerWidth / 2;
  const centerY = typeof window === "undefined" ? 864 : window.innerHeight - 36;

  return {
    left: centerX - width / 2,
    top: centerY - height / 2,
    width,
    height,
    centerX,
    centerY,
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}
