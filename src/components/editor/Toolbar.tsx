import {
  Eraser,
  FlipHorizontal2,
  FlipVertical2,
  Move,
  PaintBucket,
  Pencil,
  Pipette,
  Redo2,
  RotateCw,
  Scaling,
  Slash,
  Square,
  SquareDashedMousePointer,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import type { PixelEditorEngine } from "../../editor/PixelEditorEngine";
import { SHORTCUTS, type ShortcutId } from "../../editor/shortcuts";
import type { Dictionary } from "../../i18n";
import { useTranslation } from "../../i18n/useTranslation";
import { IconButton } from "../common/IconButton";

type EditorTexts = Dictionary["editor"];

interface ToolbarItem {
  id: ShortcutId | "resize";
  label: keyof EditorTexts["tools"];
  Icon: LucideIcon;
  /** Age no clique. Sem isto, a ferramenta fica selecionada e age no canvas. */
  onClick?: () => void;
  isDisabled?: boolean;
}

interface ToolbarGroup {
  label: keyof EditorTexts["toolGroups"];
  items: ToolbarItem[];
}

interface ToolbarProps {
  engine: PixelEditorEngine;
  activeTool: string;
  onSelectTool: (id: string) => void;
  onResize: () => void;
}

/** Ferramentas em grupos de ate quatro, um por linha. */
export function Toolbar({ engine, activeTool, onSelectTool, onResize }: ToolbarProps) {
  const t = useTranslation();
  const { history } = engine;

  const groups: ToolbarGroup[] = [
    {
      label: "general",
      items: [
        { id: "undo", label: "undo", Icon: Undo2, onClick: () => engine.undo(), isDisabled: !history.canUndo },
        { id: "redo", label: "redo", Icon: Redo2, onClick: () => engine.redo(), isDisabled: !history.canRedo },
      ],
    },
    {
      label: "drawing",
      items: [
        { id: "pencil", label: "pencil", Icon: Pencil },
        { id: "eraser", label: "eraser", Icon: Eraser },
        { id: "bucket", label: "bucket", Icon: PaintBucket },
        { id: "eyedropper", label: "eyedropper", Icon: Pipette },
      ],
    },
    {
      label: "shapes",
      items: [
        { id: "line", label: "line", Icon: Slash },
        { id: "rectangle", label: "rectangle", Icon: Square },
        { id: "selection", label: "selection", Icon: SquareDashedMousePointer },
        { id: "move-selection", label: "moveSelection", Icon: Move },
      ],
    },
    {
      label: "transform",
      items: [
        {
          id: "mirror-h",
          label: "mirrorHorizontal",
          Icon: FlipHorizontal2,
          onClick: () => engine.applyInstantTool("mirror-h"),
        },
        {
          id: "mirror-v",
          label: "mirrorVertical",
          Icon: FlipVertical2,
          onClick: () => engine.applyInstantTool("mirror-v"),
        },
        { id: "rotate", label: "rotate", Icon: RotateCw, onClick: () => engine.applyInstantTool("rotate") },
        { id: "resize", label: "resize", Icon: Scaling, onClick: onResize },
      ],
    },
  ];

  const tooltip = ({ id, label }: ToolbarItem) =>
    id === "resize" ? t.editor.tools[label] : `${t.editor.tools[label]} (${SHORTCUTS[id]})`;

  return (
    <nav className="shrink-0 border-r border-line p-3 flex flex-col gap-4 overflow-y-auto">
      {groups.map((group) => (
        <section key={group.label}>
          <h3 className="text-caption text-muted tracking-wide uppercase mb-1.5">{t.editor.toolGroups[group.label]}</h3>
          <div className="grid grid-cols-4 gap-1">
            {group.items.map((item) => (
              <IconButton
                key={item.id}
                sizeClassName="size-9"
                icon={<item.Icon size={17} />}
                label={tooltip(item)}
                isActive={!item.onClick && item.id === activeTool}
                disabled={item.isDisabled}
                onClick={item.onClick ?? (() => onSelectTool(item.id))}
              />
            ))}
          </div>
        </section>
      ))}
    </nav>
  );
}
