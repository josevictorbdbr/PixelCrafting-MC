import { useCallback, useEffect, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { Loader2 } from "lucide-react";
import { translateError } from "../../i18n/errors";
import { useTranslation } from "../../i18n/useTranslation";
import {
  deleteCustomTemplate,
  hasHiddenTemplates,
  hideBuiltinTemplate,
  importCustomTemplate,
  listTemplates,
  restoreBuiltinTemplates,
} from "../../services/templateService";
import type { TemplateMeta } from "../../types/template";
import { templateLabel } from "../../utils/templateLabel";
import { fileName } from "../../utils/textureName";
import { Button } from "../common/Button";
import { ConfirmDialog } from "../common/ConfirmDialog";
import { Modal } from "../common/Modal";

interface ManageTemplatesDialogProps {
  onClose: () => void;
}

/** Importar e excluir templates. Um embutido so e ocultado, e pode voltar. */
export function ManageTemplatesDialog({ onClose }: ManageTemplatesDialogProps) {
  const t = useTranslation();
  const [templates, setTemplates] = useState<TemplateMeta[] | null>(null);
  const [hasHidden, setHasHidden] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const selected = templates?.find((template) => template.id === selectedId);

  const reload = useCallback(async () => {
    setTemplates(await listTemplates());
    setHasHidden(await hasHiddenTemplates());
  }, []);

  useEffect(() => {
    reload().catch(setError);
  }, [reload]);

  /** Roda uma alteracao e atualiza a lista. */
  const run = async (change: () => Promise<unknown>) => {
    setIsBusy(true);
    setError(null);
    try {
      await change();
      await reload();
    } catch (err) {
      setError(err);
    } finally {
      setIsBusy(false);
    }
  };

  const handleImport = async () => {
    const path = await open({
      multiple: false,
      filters: [{ name: t.texture.pngFilterName, extensions: ["png"] }],
    });
    if (!path) return;
    await run(async () => {
      const added = await importCustomTemplate(path, fileName(path).replace(/\.png$/i, ""));
      setSelectedId(added.id);
    });
  };

  const handleDelete = () => {
    if (!selected) return;
    // Um embutido pode ser restaurado, entao nao precisa de confirmacao.
    if (selected.isCustom) setIsConfirming(true);
    else void run(() => hideBuiltinTemplate(selected.id));
  };

  const handleConfirmDelete = async () => {
    if (selected) await run(() => deleteCustomTemplate(selected.id));
    setIsConfirming(false);
  };

  return (
    <>
      <Modal title={t.settings.manageTemplatesDialogTitle} onClose={onClose} widthClassName="w-96">
        {error !== null && <p className="text-caption text-red-400 mb-2">{translateError(t, error)}</p>}
        {!templates ? (
          <Loader2 size={16} className="animate-spin text-muted mb-4" />
        ) : (
          <ul className="flex flex-col gap-1 max-h-60 overflow-y-auto mb-4">
            {templates.map((template) => (
              <li key={template.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(template.id)}
                  aria-pressed={template.id === selectedId}
                  className={`w-full flex items-center justify-between gap-3 px-2 py-1.5 rounded-sm text-left transition-colors cursor-pointer border ${
                    template.id === selectedId ? "border-accent bg-accent/10" : "border-transparent hover:bg-canvas"
                  }`}
                >
                  <span className="text-body text-ink truncate">{templateLabel(template, t)}</span>
                  <span className="text-caption text-muted shrink-0">
                    {template.width}x{template.height}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex gap-2">
          <Button onClick={handleImport} disabled={isBusy} className="flex-1 justify-center">
            {t.settings.importTemplateButton}
          </Button>
          <Button
            variant="danger"
            onClick={handleDelete}
            disabled={!selected || isBusy}
            className="flex-1 justify-center"
          >
            {t.common.delete}
          </Button>
        </div>
        {hasHidden && (
          <Button
            variant="ghost"
            onClick={() => run(restoreBuiltinTemplates)}
            disabled={isBusy}
            className="w-full justify-center mt-2"
          >
            {t.settings.restoreTemplatesButton}
          </Button>
        )}
      </Modal>
      {isConfirming && selected && (
        <ConfirmDialog
          title={t.settings.deleteTemplateTitle}
          message={t.settings.deleteTemplateConfirm(selected.name)}
          confirmLabel={t.common.delete}
          onConfirm={handleConfirmDelete}
          onCancel={() => setIsConfirming(false)}
          isBusy={isBusy}
        />
      )}
    </>
  );
}
