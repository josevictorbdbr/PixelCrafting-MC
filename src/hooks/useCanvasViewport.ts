import { useCallback, useEffect, useLayoutEffect, useRef, type PointerEvent } from "react";
import { useEditorStore } from "../store/useEditorStore";

const MIDDLE_BUTTON = 1;
/** Mesmo valor do `p-8` da area em volta do canvas, dos dois lados. */
const PADDING_PX = 64;

/** Zoom ajustado a area visivel, zoom na roda do mouse e arraste com o botao do meio. */
export function useCanvasViewport(width: number, height: number) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const zoom = useEditorStore((s) => s.zoom);
  const setZoom = useEditorStore((s) => s.setZoom);
  const zoomIn = useEditorStore((s) => s.zoomIn);
  const zoomOut = useEditorStore((s) => s.zoomOut);

  /** Ponto da textura (0 a 1) que deve continuar na mesma posicao da tela apos o zoom. */
  const anchorRef = useRef<{ fractionX: number; fractionY: number; clientX: number; clientY: number } | null>(null);
  const panRef = useRef<{ x: number; y: number } | null>(null);

  const fit = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const scale = Math.min(
      (viewport.clientWidth - PADDING_PX) / width,
      (viewport.clientHeight - PADDING_PX) / height,
    );
    // Escala inteira deixa todos os pixels do mesmo tamanho.
    setZoom(scale >= 1 ? Math.floor(scale) * 100 : Math.floor(scale * 100));
  }, [width, height, setZoom]);

  useLayoutEffect(fit, [fit]);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const viewport = viewportRef.current;
    const canvas = viewport?.querySelector("canvas");
    anchorRef.current = null;
    if (!anchor || !viewport || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    viewport.scrollLeft += rect.left + anchor.fractionX * rect.width - anchor.clientX;
    viewport.scrollTop += rect.top + anchor.fractionY * rect.height - anchor.clientY;
  }, [zoom]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const handleWheel = (e: WheelEvent) => {
      if (e.shiftKey || e.deltaY === 0) return;
      e.preventDefault();
      const rect = viewport.querySelector("canvas")?.getBoundingClientRect();
      if (rect) {
        anchorRef.current = {
          fractionX: (e.clientX - rect.left) / rect.width,
          fractionY: (e.clientY - rect.top) / rect.height,
          clientX: e.clientX,
          clientY: e.clientY,
        };
      }
      if (e.deltaY < 0) zoomIn();
      else zoomOut();
    };
    // O React registra `wheel` como passivo, o que impediria o preventDefault.
    viewport.addEventListener("wheel", handleWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", handleWheel);
  }, [zoomIn, zoomOut]);

  const panHandlers = {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      if (e.button !== MIDDLE_BUTTON) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      panRef.current = { x: e.clientX, y: e.clientY };
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      const last = panRef.current;
      if (!last) return;
      e.currentTarget.scrollLeft -= e.clientX - last.x;
      e.currentTarget.scrollTop -= e.clientY - last.y;
      panRef.current = { x: e.clientX, y: e.clientY };
    },
    onPointerUp: () => {
      panRef.current = null;
    },
    onPointerCancel: () => {
      panRef.current = null;
    },
  };

  return { viewportRef, panHandlers, fit };
}
