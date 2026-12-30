import { useCallback, useEffect, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Loader2 } from "lucide-react";
import { ConfirmDialog } from "../../components/common/ConfirmDialog";
import { Notice } from "../../components/common/Notice";
import { CanvasArea } from "../../components/editor/CanvasArea";
import { ColorPickerDialog } from "../../components/editor/ColorPickerDialog";
import { EditorHeader } from "../../components/editor/EditorHeader";
import { LayerPanel } from "../../components/editor/LayerPanel";
import { PalettesPanel } from "../../components/editor/palette/PalettesPanel";
import { ResizeTextureDialog } from "../../components/editor/ResizeTextureDialog";
import { Toolbar } from "../../components/editor/Toolbar";
import { ToolOptionsBar } from "../../components/editor/ToolOptionsBar";
import { TextureFormDialog } from "../../components/texture/TextureFormDialog";
import type { ShortcutId } from "../../editor/shortcuts";
import { useCloseGuard } from "../../hooks/useCloseGuard";
import { useEditorShortcuts } from "../../hooks/useEditorShortcuts";
import { useTextureSession } from "../../hooks/useTextureSession";
import { translateError } from "../../i18n/errors";
import { useTranslation } from "../../i18n/useTranslation";
import { useEditorStore } from "../../store/useEditorStore";
import { useProjectStore } from "../../store/useProjectStore";
import { useUIStore } from "../../store/useUIStore";
import type { TextureSummary } from "../../types/texture";
import { hexToRgba, rgbaToHex } from "../../utils/color";

const REJECTED_NOTICE_MS = 4000;

type OpenDialog = "color" | "resize" | "saveAs" | null;
/** O que o usuario tentou fazer quando o save falhou. */
type LeaveAttempt = "back" | "closeWindow" | null;

export function EditorScreen() {
  const goTo = useUIStore((s) => s.goTo);
  const project = useProjectStore((s) => s.activeProject);
  const texture = useEditorStore((s) => s.activeTexture);

  useEffect(() => {
    if (!project || !texture) goTo("main");
  }, [project, texture, goTo]);

  return project && texture && <Editor projectId={project.id} texture={texture} />;
}

function Editor({ projectId, texture }: { projectId: string; texture: TextureSummary }) {
  const t = useTranslation();
  const goTo = useUIStore((s) => s.goTo);
  const clearActiveTexture = useEditorStore((s) => s.clearActiveTexture);
  const setActiveTexture = useEditorStore((s) => s.setActiveTexture);
  const activeTool = useEditorStore((s) => s.activeTool);
  const setActiveTool = useEditorStore((s) => s.setActiveTool);
  const activeColor = useEditorStore((s) => s.activeColor);
  const activeAlpha = useEditorStore((s) => s.activeAlpha);
  const setColor = useEditorStore((s) => s.setColor);
  const zoomIn = useEditorStore((s) => s.zoomIn);
  const zoomOut = useEditorStore((s) => s.zoomOut);
  const toggleGrid = useEditorStore((s) => s.toggleGrid);

  const { session, loadError, resize, saveAs } = useTextureSession(projectId, texture.category, texture.name);
  const engine = session?.engine ?? null;
  const saver = session?.saver ?? null;

  const [dialog, setDialog] = useState<OpenDialog>(null);
  const [leaveAttempt, setLeaveAttempt] = useState<LeaveAttempt>(null);
  const [rejectedCode, setRejectedCode] = useState<string | null>(null);
  const fitRef = useRef(() => {});

  useEffect(() => {
    if (!engine) return;
    engine.onColorPicked = (color) => setColor(rgbaToHex(color), color[3]);
    engine.onActionRejected = setRejectedCode;
  }, [engine, setColor]);

  useEffect(() => {
    engine?.setActiveTool(activeTool);
  }, [engine, activeTool]);

  useEffect(() => {
    engine?.setActiveColor(hexToRgba(activeColor, activeAlpha));
  }, [engine, activeColor, activeAlpha]);

  useEffect(() => {
    if (!rejectedCode) return;
    const timer = setTimeout(() => setRejectedCode(null), REJECTED_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [rejectedCode]);

  const leave = useCallback(() => {
    clearActiveTexture();
    goTo("main");
  }, [clearActiveTexture, goTo]);

  const handleBack = async () => {
    if (!saver || (await saver.flush())) leave();
    else setLeaveAttempt("back");
  };

  useCloseGuard(async () => {
    if (!saver || (await saver.flush())) return true;
    setLeaveAttempt("closeWindow");
    return false;
  });

  const handlePaste = () => {
    if (!engine?.canPaste) return;
    // Primeiro a ferramenta: trocar depois desfaria a selecao do pedaco colado.
    engine.setActiveTool("move-selection");
    setActiveTool("move-selection");
    engine.paste();
  };

  const handleShortcut = (id: ShortcutId) => {
    if (!engine || !saver) return;
    const { brushSize } = engine.options;
    const actions: Partial<Record<ShortcutId, () => void>> = {
      undo: () => engine.undo(),
      redo: () => engine.redo(),
      save: () => void saver.flush(),
      copy: () => engine.copy(),
      cut: () => engine.cut(),
      paste: handlePaste,
      selectAll: () => {
        engine.setActiveTool("selection");
        setActiveTool("selection");
        engine.selectAll();
      },
      "mirror-h": () => engine.applyInstantTool(id),
      "mirror-v": () => engine.applyInstantTool(id),
      rotate: () => engine.applyInstantTool(id),
      brushSmaller: () => engine.setOptions({ brushSize: brushSize - 1 }),
      brushLarger: () => engine.setOptions({ brushSize: brushSize + 1 }),
      grid: toggleGrid,
      zoomIn,
      zoomOut,
      zoomFit: () => fitRef.current(),
    };
    const action = actions[id];
    if (action) action();
    else setActiveTool(id);
  };

  useEditorShortcuts({
    onShortcut: handleShortcut,
    onDelete: () => engine?.clearSelectedPixels(),
    // Com selecao, o Esc so desfaz a selecao.
    onEscape: () => {
      if (engine?.selection) engine.setSelection(null);
      else void handleBack();
    },
  });

  const closeDialog = () => setDialog(null);

  return (
    <div className="h-full flex flex-col bg-canvas">
      <EditorHeader
        texture={texture}
        engine={engine}
        saveStatus={saver?.status ?? "saved"}
        onBack={handleBack}
        onSave={() => void saver?.flush()}
        onSaveAs={() => setDialog("saveAs")}
      />
      {saver?.status === "error" && (
        <Notice
          message={t.editor.saveFailed(translateError(t, saver.error))}
          action={{ label: t.common.tryAgain, onClick: () => void saver.flush() }}
        />
      )}
      {rejectedCode && (
        <Notice
          tone="warning"
          message={translateError(t, { code: rejectedCode, params: {} })}
          onDismiss={() => setRejectedCode(null)}
        />
      )}

      {!engine ? (
        <div className="flex-1 flex items-center justify-center gap-2 text-muted text-body">
          {loadError !== null ? (
            <p className="text-red-400">{translateError(t, loadError)}</p>
          ) : (
            <>
              <Loader2 size={16} className="animate-spin" />
              {t.editor.loadingTexture}
            </>
          )}
        </div>
      ) : (
        <div className="flex-1 flex min-h-0">
          <Toolbar
            engine={engine}
            activeTool={activeTool}
            onSelectTool={setActiveTool}
            onResize={() => setDialog("resize")}
          />
          <div className="flex-1 flex flex-col min-w-0">
            <ToolOptionsBar engine={engine} onOpenColorPicker={() => setDialog("color")} onPaste={handlePaste} />
            <CanvasArea engine={engine} fitRef={fitRef} />
          </div>
          <aside className="w-60 shrink-0 border-l border-line p-3 flex flex-col gap-5 overflow-y-auto">
            <LayerPanel engine={engine} />
            <PalettesPanel
              projectId={projectId}
              activeColorHex={activeColor}
              activeAlpha={activeAlpha}
              onUseColor={setColor}
            />
          </aside>
        </div>
      )}

      {dialog === "color" && (
        <ColorPickerDialog
          initialHex={activeColor}
          initialAlpha={activeAlpha}
          onCancel={closeDialog}
          onConfirm={(hex, alpha) => {
            setColor(hex, alpha);
            closeDialog();
          }}
        />
      )}
      {dialog === "resize" && engine && (
        <ResizeTextureDialog
          initialWidth={engine.width}
          initialHeight={engine.height}
          onSubmit={async (width, height) => {
            await resize(width, height);
            closeDialog();
          }}
          onClose={closeDialog}
        />
      )}
      {dialog === "saveAs" && engine && (
        <TextureFormDialog
          projectId={projectId}
          title={t.editor.saveAsDialogTitle}
          confirmLabel={t.common.save}
          busyLabel={t.common.saving}
          initialCategory={texture.category}
          note={t.editor.saveAsResolutionNote(engine.width, engine.height)}
          onSubmit={async (name, category) => {
            const created = await saveAs(name, category);
            closeDialog();
            if (created) setActiveTexture(created);
          }}
          onClose={closeDialog}
        />
      )}
      {leaveAttempt && (
        <ConfirmDialog
          title={t.editor.leaveUnsavedTitle}
          message={t.editor.leaveUnsavedMessage}
          confirmLabel={t.editor.leaveUnsavedButton}
          onConfirm={() => {
            if (leaveAttempt === "closeWindow") void getCurrentWindow().destroy();
            else leave();
          }}
          onCancel={() => setLeaveAttempt(null)}
        />
      )}
    </div>
  );
}
