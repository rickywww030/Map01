import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { LandmarkSheet } from "./components/LandmarkSheet";
import { landmarks } from "./data/landmarks";
import type { Landmark, Transform, Viewport } from "./types";
import { assetUrl } from "./utils/assets";
import { clamp, clampTransform, coverScale, initialTransform, MAP_SIZE } from "./utils/map";

const EMPTY_VIEWPORT: Viewport = { width: 0, height: 0 };
const DRAG_THRESHOLD = 8;
const DESIGN_SIZE = { width: 1080, height: 1920 };

type Gesture = {
  start: { x: number; y: number };
  transform: Transform;
  moved: boolean;
  pinch?: { distance: number; anchorX: number; anchorY: number; midpointX: number; midpointY: number; scale: number };
};

export default function App() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const sheetElementRef = useRef<HTMLDivElement | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<Gesture | null>(null);
  const initialized = useRef(false);
  const previousTransform = useRef<Transform | null>(null);
  const lastTap = useRef<{ at: number; x: number; y: number } | null>(null);
  const [viewport, setViewport] = useState<Viewport>(EMPTY_VIEWPORT);
  const [transform, setTransform] = useState<Transform>({ x: 0, y: 0, scale: 1 });
  const [selected, setSelected] = useState<Landmark | null>(null);
  const [sheetHeight, setSheetHeight] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [uiScale, setUiScale] = useState(1);

  const minScale = viewport.width ? coverScale(viewport) : 1;
  const maxScale = minScale * 4;
  const safeTop = 16;

  const setSheetRef = useCallback((element: HTMLDivElement | null) => {
    sheetElementRef.current = element;
  }, []);

  useLayoutEffect(() => {
    const updateScale = () => {
      setUiScale(Math.min(window.innerWidth / DESIGN_SIZE.width, window.innerHeight / DESIGN_SIZE.height));
    };
    updateScale();
    window.addEventListener("resize", updateScale);
    window.visualViewport?.addEventListener("resize", updateScale);
    return () => {
      window.removeEventListener("resize", updateScale);
      window.visualViewport?.removeEventListener("resize", updateScale);
    };
  }, []);

  useLayoutEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const box = element.getBoundingClientRect();
      setViewport({ width: box.width, height: box.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!viewport.width || !viewport.height) return;
    setTransform((current) => {
      if (!initialized.current) {
        initialized.current = true;
        return initialTransform(viewport);
      }
      return clampTransform({ ...current, scale: clamp(current.scale, minScale, maxScale) }, viewport);
    });
  }, [viewport, minScale, maxScale]);

  useEffect(() => {
    if (!selected || !sheetElementRef.current) return;
    const observer = new ResizeObserver(([entry]) => setSheetHeight(entry.contentRect.height));
    observer.observe(sheetElementRef.current);
    return () => observer.disconnect();
  }, [selected]);

  const focusLandmark = useCallback((landmark: Landmark) => {
    if (!viewport.width) return;
    setTransform((current) => {
      const targetScale = clamp(current.scale, minScale, maxScale);
      const occupiedHeight = sheetHeight || Math.min(viewport.height * 0.66, 560);
      const visibleHeight = viewport.height - occupiedHeight;
      const targetX = viewport.width / 2;
      const targetY = Math.max(safeTop + 90, visibleHeight * 0.42);
      return clampTransform({
        x: targetX - landmark.x * MAP_SIZE.width * targetScale,
        y: targetY - landmark.y * MAP_SIZE.height * targetScale,
        scale: targetScale
      }, viewport);
    });
  }, [maxScale, minScale, sheetHeight, viewport]);

  useEffect(() => {
    if (selected && !isClosing) focusLandmark(selected);
  }, [selected, sheetHeight, viewport, focusLandmark, isClosing]);

  const selectLandmark = useCallback((landmark: Landmark) => {
    if (isClosing || selected?.id === landmark.id) return;
    previousTransform.current = transform;
    setSelected(landmark);
  }, [isClosing, selected?.id, transform]);

  const closeSheet = useCallback(() => {
    if (!selected || isClosing) return;
    setIsClosing(true);
    window.setTimeout(() => {
      if (previousTransform.current) setTransform(clampTransform(previousTransform.current, viewport));
      setSelected(null);
      setIsClosing(false);
      setSheetHeight(0);
    }, 370);
  }, [isClosing, selected, viewport]);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeSheet();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [closeSheet]);

  const zoomAt = useCallback((screenX: number, screenY: number, factor: number) => {
    setTransform((current) => {
      const scale = clamp(current.scale * factor, minScale, maxScale);
      const mapX = (screenX - current.x) / current.scale;
      const mapY = (screenY - current.y) / current.scale;
      return clampTransform({ x: screenX - mapX * scale, y: screenY - mapY * scale, scale }, viewport);
    });
  }, [maxScale, minScale, viewport]);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const localScale = element.clientWidth / rect.width;
      const delta = (event.deltaMode === 1 ? event.deltaY * 16 : event.deltaMode === 2 ? event.deltaY * rect.height : event.deltaY) * localScale;
      const factor = Math.exp(-delta * (event.ctrlKey ? 0.002 : 0.0015));
      zoomAt((event.clientX - rect.left) * localScale, (event.clientY - rect.top) * localScale, factor);
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  function establishPinch(): void {
    const [a, b] = Array.from(pointers.current.values());
    if (!a || !b) return;
    const midpointX = (a.x + b.x) / 2;
    const midpointY = (a.y + b.y) / 2;
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    gesture.current = {
      start: { x: midpointX, y: midpointY },
      transform,
      moved: true,
      pinch: {
        distance,
        anchorX: (midpointX - transform.x) / transform.scale,
        anchorY: (midpointY - transform.y) / transform.scale,
        midpointX,
        midpointY,
        scale: transform.scale
      }
    };
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const rect = event.currentTarget.getBoundingClientRect();
    const localScale = event.currentTarget.clientWidth / rect.width;
    const point = { x: (event.clientX - rect.left) * localScale, y: (event.clientY - rect.top) * localScale };
    pointers.current.set(event.pointerId, point);
    if (pointers.current.size === 1) gesture.current = { start: point, transform, moved: false };
    if (pointers.current.size === 2) establishPinch();
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const localScale = event.currentTarget.clientWidth / rect.width;
    pointers.current.set(event.pointerId, { x: (event.clientX - rect.left) * localScale, y: (event.clientY - rect.top) * localScale });
    const active = gesture.current;
    if (!active) return;
    if (pointers.current.size >= 2 && active.pinch) {
      const [a, b] = Array.from(pointers.current.values());
      if (!a || !b) return;
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      const scale = clamp(active.pinch.scale * Math.hypot(a.x - b.x, a.y - b.y) / active.pinch.distance, minScale, maxScale);
      setTransform(clampTransform({ x: midX - active.pinch.anchorX * scale, y: midY - active.pinch.anchorY * scale, scale }, viewport));
      setIsDragging(true);
      return;
    }
    const point = pointers.current.get(event.pointerId);
    if (!point || pointers.current.size !== 1) return;
    const distance = Math.hypot(point.x - active.start.x, point.y - active.start.y);
    if (distance >= DRAG_THRESHOLD) active.moved = true;
    if (active.moved) {
      setTransform(clampTransform({ ...active.transform, x: active.transform.x + point.x - active.start.x, y: active.transform.y + point.y - active.start.y }, viewport));
      setIsDragging(true);
    }
  }

  function onPointerEnd(event: React.PointerEvent<HTMLDivElement>) {
    const active = gesture.current;
    const point = pointers.current.get(event.pointerId);
    pointers.current.delete(event.pointerId);
    if (pointers.current.size === 1) {
      const only = Array.from(pointers.current.values())[0];
      gesture.current = { start: only, transform, moved: true };
    } else if (pointers.current.size === 0) {
      if (active && !active.moved && point) {
        const now = Date.now();
        if (lastTap.current && now - lastTap.current.at < 280 && Math.hypot(lastTap.current.x - point.x, lastTap.current.y - point.y) < 28) {
          zoomAt(point.x, point.y, 1.75);
          lastTap.current = null;
        } else {
          lastTap.current = { at: now, x: point.x, y: point.y };
        }
      }
      gesture.current = null;
      setIsDragging(false);
    }
  }

  function resetMap() {
    setTransform(initialTransform(viewport));
  }

  return (
    <main className="app-stage">
      <div className="app" style={{ "--ui-scale": uiScale } as CSSProperties}>
        <div className={`map-viewport${isDragging ? " is-dragging" : ""}`} ref={viewportRef} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}>
          <div className="map-world" style={{ transform: `translate3d(${transform.x}px, ${transform.y}px, 0) scale(${transform.scale})` }}>
            <img className="map-image" src={assetUrl("map-background.png")} alt="台中中區歷史街區地圖" draggable={false} />
            {landmarks.map((landmark) => (
              <button key={landmark.id} className={`landmark${selected?.id === landmark.id ? " is-selected" : ""}`} style={{ left: `${landmark.x * 100}%`, top: `${landmark.y * 100}%` }} onPointerDown={(event) => event.stopPropagation()} onClick={() => selectLandmark(landmark)} aria-label={`查看${landmark.name}資訊`}>
                <img src={landmark.icon} alt="" draggable={false} />
              </button>
            ))}
          </div>
          <header className="map-title">
            <span>TAICHUNG HERITAGE WALK</span>
            <strong>臺中中區・建築尋跡</strong>
            <p>拖曳地圖，點選建築探索故事</p>
          </header>
          <div className="map-controls" aria-label="地圖控制" onPointerDown={(event) => event.stopPropagation()}>
            <button type="button" onClick={() => zoomAt(viewport.width - 42, 172, 1.24)} aria-label="放大地圖">＋</button>
            <button type="button" onClick={() => zoomAt(viewport.width - 42, 172, 1 / 1.24)} aria-label="縮小地圖">−</button>
            <button type="button" onClick={resetMap} aria-label="重設地圖">⌖</button>
          </div>
        </div>
        {selected && <div className={`map-scrim${isClosing ? " is-closing" : ""}`} onClick={closeSheet} aria-hidden="true" />}
        {selected && <LandmarkSheet landmark={selected} closing={isClosing} sheetRef={setSheetRef} onClose={closeSheet} />}
      </div>
    </main>
  );
}
