import { useEffect, type RefObject } from "react";
import type { PixelEditorEngine } from "../../editor/PixelEditorEngine";
import { useCanvasViewport } from "../../hooks/useCanvasViewport";
import { useEditorStore } from "../../store/useEditorStore";
import { PixelCanvas } from "./PixelCanvas";
import { ZoomControl } from "./ZoomControl";

interface CanvasAreaProps {
  engine: PixelEditorEngine;
  /** Deixa o atalho de "ajustar a tela" chamar o mesmo codigo do botao. */
  fitRef: RefObject<() => void>;
}

/** Canvas com rolagem e a barra de zoom embaixo. */
export function CanvasArea({ engine, fitRef }: CanvasAreaProps) {
  const zoom = useEditorStore((s) => s.zoom);
  const showGrid = useEditorStore((s) => s.showGrid);
  const { viewportRef, panHandlers, fit } = useCanvasViewport(engine.width, engine.height);

  useEffect(() => {
    fitRef.current = fit;
  }, [fit, fitRef]);

  return (
    <>
      <div ref={viewportRef} className="flex-1 min-h-0 overflow-auto bg-panel" {...panHandlers}>
        {/* w-max + m-auto: centraliza quando cabe e rola ate todos os cantos quando nao cabe. */}
        <div className="flex w-max min-w-full min-h-full p-8">
          <div className="m-auto">
            <PixelCanvas engine={engine} zoom={zoom} showGrid={showGrid} />
          </div>
        </div>
      </div>
      <ZoomControl width={engine.width} height={engine.height} onFit={fit} />
    </>
  );
}
