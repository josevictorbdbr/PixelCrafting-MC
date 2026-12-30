import { useEffect, useState } from "react";
import { LayoutTemplate, Loader2 } from "lucide-react";
import type { PixelEditorEngine } from "../../editor/PixelEditorEngine";
import { translateError } from "../../i18n/errors";
import { useTranslation } from "../../i18n/useTranslation";
import { getTemplatePixels, listTemplates } from "../../services/templateService";
import type { TemplateMeta } from "../../types/template";
import { templateLabel } from "../../utils/templateLabel";
import { IconButton } from "../common/IconButton";
import { Modal } from "../common/Modal";

interface TemplatePickerProps {
  engine: PixelEditorEngine;
  onAddLayer: (name: string, pixels: Uint8ClampedArray) => void;
}

/** Botao que abre a lista de templates; escolher um cria uma camada com ele. */
export function TemplatePicker({ engine, onAddLayer }: TemplatePickerProps) {
  const t = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <IconButton
        sizeClassName="size-7"
        icon={<LayoutTemplate size={15} />}
        label={t.editor.addFromTemplate}
        disabled={engine.stack.isFull}
        onClick={() => setIsOpen(true)}
      />
      {isOpen && <TemplateDialog engine={engine} onAddLayer={onAddLayer} onClose={() => setIsOpen(false)} />}
    </>
  );
}

function TemplateDialog({ engine, onAddLayer, onClose }: TemplatePickerProps & { onClose: () => void }) {
  const t = useTranslation();
  const [templates, setTemplates] = useState<TemplateMeta[] | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    listTemplates().then(setTemplates).catch(setError);
  }, []);

  const handleSelect = async (template: TemplateMeta) => {
    setApplyingId(template.id);
    setError(null);
    try {
      onAddLayer(templateLabel(template, t), await getTemplatePixels(template.id, engine.width, engine.height));
      onClose();
    } catch (err) {
      setError(err);
      setApplyingId(null);
    }
  };

  return (
    <Modal title={t.editor.templatesDialogTitle} onClose={onClose} widthClassName="w-96">
      {error !== null && <p className="text-caption text-red-400 mb-3">{translateError(t, error)}</p>}
      {!templates ? (
        error === null && <Loader2 size={16} className="animate-spin text-muted" />
      ) : templates.length === 0 ? (
        <p className="text-body text-muted">{t.editor.templatesEmpty}</p>
      ) : (
        <ul className="flex flex-col gap-1 max-h-80 overflow-y-auto">
          {templates.map((template) => (
            <li key={template.id}>
              <button
                type="button"
                disabled={applyingId !== null}
                onClick={() => handleSelect(template)}
                className="w-full text-left px-3 py-2 rounded-sm text-body hover:bg-canvas transition-colors disabled:opacity-40 cursor-pointer flex items-center justify-between gap-3"
              >
                <span className="truncate">{templateLabel(template, t)}</span>
                <span className="text-caption text-muted shrink-0">
                  {template.width}x{template.height}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
