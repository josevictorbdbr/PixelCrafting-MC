import { ChevronDown, ChevronUp, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { MAX_LAYERS } from "../../editor/layers/LayerStack";
import type { PixelEditorEngine } from "../../editor/PixelEditorEngine";
import { useTranslation } from "../../i18n/useTranslation";
import { uniqueName } from "../../utils/textureName";
import { IconButton } from "../common/IconButton";
import { TemplatePicker } from "./TemplatePicker";

interface LayerPanelProps {
  engine: PixelEditorEngine;
}

const ICON_SIZE = 14;

/** Camadas, com a do topo primeiro. A opacidade aparece so para a camada ativa. */
export function LayerPanel({ engine }: LayerPanelProps) {
  const t = useTranslation();
  const { stack } = engine;
  const active = stack.active;

  const addLayer = (name: string, pixels?: Uint8ClampedArray) =>
    stack.add(uniqueName(name, stack.layers.map((layer) => layer.name)), pixels);

  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-caption text-muted tracking-wide">
          {t.editor.layersHeading} {stack.layers.length}/{MAX_LAYERS}
        </h3>
        <div className="flex items-center">
          <TemplatePicker engine={engine} onAddLayer={addLayer} />
          <IconButton
            sizeClassName="size-7"
            icon={<Plus size={16} />}
            label={t.editor.addLayerButton}
            disabled={stack.isFull}
            onClick={() => addLayer(t.editor.layerDefaultName)}
          />
        </div>
      </div>

      <ul className="flex flex-col gap-1">
        {stack.layers.map((layer) => {
          const isActive = layer === active;
          return (
            <li
              key={layer.id}
              className={`flex items-center rounded-sm border ${
                isActive ? "bg-panel border-accent/50 text-ink" : "border-transparent text-muted hover:bg-panel/60"
              }`}
            >
              <IconButton
                sizeClassName="size-8"
                icon={layer.visible ? <Eye size={ICON_SIZE} /> : <EyeOff size={ICON_SIZE} />}
                label={t.editor.toggleLayerVisibilityAriaLabel(layer.name)}
                aria-pressed={layer.visible}
                onClick={() => stack.setVisible(layer, !layer.visible)}
              />
              <button
                type="button"
                onClick={() => engine.setActiveLayer(layer.id)}
                aria-pressed={isActive}
                title={layer.name}
                className={`flex-1 min-w-0 h-8 text-left text-body truncate cursor-pointer ${layer.visible ? "" : "opacity-50"}`}
              >
                {layer.name}
              </button>
              {layer.opacity < 100 && (
                <span className="text-caption text-muted px-2 tabular-nums">{layer.opacity}%</span>
              )}
            </li>
          );
        })}
      </ul>

      <div className="flex items-center mt-2">
        <label className="flex-1 min-w-0 flex items-center gap-2 text-caption text-muted">
          <input
            type="range"
            min={0}
            max={100}
            value={active.opacity}
            aria-label={t.editor.opacityLabel}
            title={t.editor.opacityLabel}
            onChange={(e) => engine.previewLayerOpacity(active, Number(e.target.value))}
            onPointerUp={() => stack.commitOpacity()}
            onKeyUp={() => stack.commitOpacity()}
            onBlur={() => stack.commitOpacity()}
            className="flex-1 min-w-0 accent-accent cursor-pointer"
          />
          <span className="w-9 tabular-nums">{active.opacity}%</span>
        </label>
        <IconButton
          sizeClassName="size-7"
          icon={<ChevronUp size={ICON_SIZE} />}
          label={t.editor.moveLayerUpAriaLabel}
          disabled={active === stack.layers[0]}
          onClick={() => stack.move(active.id, -1)}
        />
        <IconButton
          sizeClassName="size-7"
          icon={<ChevronDown size={ICON_SIZE} />}
          label={t.editor.moveLayerDownAriaLabel}
          disabled={active === stack.layers.at(-1)}
          onClick={() => stack.move(active.id, 1)}
        />
        <IconButton
          sizeClassName="size-7"
          icon={<Trash2 size={ICON_SIZE} />}
          label={t.editor.deleteLayerAriaLabel(active.name)}
          disabled={stack.layers.length <= 1}
          onClick={() => stack.remove(active.id)}
        />
      </div>
    </section>
  );
}
