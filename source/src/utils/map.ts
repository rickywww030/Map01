import type { Transform, Viewport } from "../types";

export const MAP_SIZE = { width: 1476, height: 988 };
// 依地圖示意圖的初始畫面對位：將中區建築群置於可視範圍中央。
const INITIAL_FOCUS_X = 711;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function coverScale(viewport: Viewport): number {
  return Math.max(viewport.width / MAP_SIZE.width, viewport.height / MAP_SIZE.height);
}

export function clampTransform(transform: Transform, viewport: Viewport): Transform {
  const renderedWidth = MAP_SIZE.width * transform.scale;
  const renderedHeight = MAP_SIZE.height * transform.scale;
  const x = renderedWidth <= viewport.width
    ? (viewport.width - renderedWidth) / 2
    : clamp(transform.x, viewport.width - renderedWidth, 0);
  const y = renderedHeight <= viewport.height
    ? (viewport.height - renderedHeight) / 2
    : clamp(transform.y, viewport.height - renderedHeight, 0);
  return { ...transform, x, y };
}

export function initialTransform(viewport: Viewport): Transform {
  const scale = coverScale(viewport);
  return clampTransform({
    x: viewport.width / 2 - INITIAL_FOCUS_X * scale,
    y: (viewport.height - MAP_SIZE.height * scale) / 2,
    scale
  }, viewport);
}
