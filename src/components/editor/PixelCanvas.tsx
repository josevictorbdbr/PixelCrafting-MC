import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { PixelEditorEngine } from "../../editor/PixelEditorEngine";
import { brushOffset } from "../../editor/tools/geometry";
import { BRUSH_SIZE_TOOL_IDS, type SelectionRect } from "../../editor/tools/Tool";
import { checkerboard } from "../../utils/checkerboard";

interface PixelCanvasProps {
  engine: PixelEditorEngine;
  zoom: number;
  showGrid: boolean;
}

interface Point {
  x: number;
  y: number;
}

const LEFT_BUTTON = 0;
const RIGHT_BUTTON = 2;
const BACKGROUND = checkerboard("#ffffff", "#d9d9d9", 8);
const GRID_LINE = "rgba(0,0,0,0.35)";
/** Abaixo disso a grade cobriria o desenho. */
const MIN_GRID_PIXEL_SIZE = 4;

/**
 * Desenha a textura no tamanho real e deixa o CSS ampliar, para o custo nao
 * crescer com o zoom. Grade, selecao e cursor sao elementos por cima.
 */
export function PixelCanvas({ engine, zoom, showGrid }: PixelCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawnRef = useRef<Uint8ClampedArray | null>(null);
  const [hover, setHover] = useState<Point | null>(null);
  const pixelSize = zoom / 100;

  // Roda a cada render, mas so desenha se a imagem final mudou.
  useEffect(() => {
    const composite = engine.stack.getComposite();
    if (drawnRef.current === composite) return;
    drawnRef.current = composite;
    canvasRef.current?.getContext("2d")?.putImageData(new ImageData(composite, engine.width, engine.height), 0, 0);
  });

  const toPixel = (e: PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.floor((e.clientX - rect.left) / pixelSize),
      y: Math.floor((e.clientY - rect.top) / pixelSize),
    };
  };

  const updateHover = ({ x, y }: Point) => {
    const isInside = x >= 0 && y >= 0 && x < engine.width && y < engine.height;
    setHover((prev) => {
      if (!isInside) return null;
      return prev?.x === x && prev.y === y ? prev : { x, y };
    });
  };

  const toStyle = ({ x0, y0, x1, y1 }: SelectionRect) => ({
    left: x0 * pixelSize,
    top: y0 * pixelSize,
    width: (x1 - x0 + 1) * pixelSize,
    height: (y1 - y0 + 1) * pixelSize,
  });

  const brushSize = BRUSH_SIZE_TOOL_IDS.has(engine.activeToolId) ? engine.options.brushSize : 1;
  const brushRect = hover && {
    x0: hover.x + brushOffset(brushSize),
    y0: hover.y + brushOffset(brushSize),
    x1: hover.x + brushOffset(brushSize) + brushSize - 1,
    y1: hover.y + brushOffset(brushSize) + brushSize - 1,
  };

  return (
    <div
      className="relative overflow-hidden outline outline-line"
      style={{ width: engine.width * pixelSize, height: engine.height * pixelSize, ...BACKGROUND }}
    >
      <canvas
        ref={canvasRef}
        width={engine.width}
        height={engine.height}
        className="block size-full pixelated cursor-crosshair touch-none"
        onPointerDown={(e) => {
          if (e.button !== LEFT_BUTTON && e.button !== RIGHT_BUTTON) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const { x, y } = toPixel(e);
          engine.pointerDown(x, y, e.button === RIGHT_BUTTON);
        }}
        onPointerMove={(e) => {
          const point = toPixel(e);
          updateHover(point);
          engine.pointerMove(point.x, point.y);
        }}
        onPointerUp={(e) => {
          const { x, y } = toPixel(e);
          engine.pointerUp(x, y);
        }}
        // O pointerup pode se perder, por exemplo ao trocar de janela no meio do traco.
        onLostPointerCapture={() => engine.finishStroke()}
        onPointerCancel={() => engine.cancelStroke()}
        onPointerLeave={() => setHover(null)}
        onContextMenu={(e) => e.preventDefault()}
      />
      {showGrid && pixelSize >= MIN_GRID_PIXEL_SIZE && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `linear-gradient(to right, ${GRID_LINE} 1px, transparent 1px), linear-gradient(to bottom, ${GRID_LINE} 1px, transparent 1px)`,
            backgroundSize: `${pixelSize}px ${pixelSize}px`,
          }}
        />
      )}
      {brushRect && (
        <div className="absolute border border-accent/80 pointer-events-none" style={toStyle(brushRect)} />
      )}
      {engine.selection && (
        <div
          data-testid="selection"
          className="absolute border border-dashed border-accent outline outline-black/40 pointer-events-none"
          style={toStyle(engine.selection)}
        />
      )}
    </div>
  );
}
