import { useState } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import { useMinecraftVersions } from "../../hooks/useMinecraftVersions";
import { translateError } from "../../i18n/errors";
import { useTranslation } from "../../i18n/useTranslation";
import type { ProjectDetails } from "../../types/project";
import { DialogActions } from "../common/DialogActions";
import { Modal } from "../common/Modal";
import { TextInput } from "../common/TextInput";
import { ProjectDetailsFields } from "./ProjectDetailsFields";
import { ProjectIconField } from "./ProjectIconField";

interface NewProjectDialogProps {
  /** Se falhar, o dialogo continua aberto e mostra o erro. */
  onSubmit: (name: string, details: ProjectDetails, iconPath: string | null) => Promise<void>;
  onClose: () => void;
}

export function NewProjectDialog({ onSubmit, onClose }: NewProjectDialogProps) {
  const t = useTranslation();
  const latestVersion = useMinecraftVersions()[0]?.id ?? "";
  const [name, setName] = useState("");
  const [details, setDetails] = useState<ProjectDetails>({ description: "", mcVersion: "", resolution: 16 });
  const [iconPath, setIconPath] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  // Ate o usuario escolher, vale a versao mais nova.
  const chosenDetails = { ...details, mcVersion: details.mcVersion || latestVersion };
  const canSubmit = name.trim().length > 0 && chosenDetails.mcVersion !== "" && !isBusy;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsBusy(true);
    setError(null);
    try {
      await onSubmit(name.trim(), chosenDetails, iconPath);
    } catch (err) {
      setError(err);
      setIsBusy(false);
    }
  };

  return (
    <Modal title={t.project.newProjectDialogTitle} onClose={onClose} isBusy={isBusy} widthClassName="w-[34rem]">
      <div className="flex gap-5">
        <ProjectIconField
          url={iconPath && convertFileSrc(iconPath)}
          onChoose={setIconPath}
          onRemove={() => setIconPath(null)}
          disabled={isBusy}
        />
        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <label className="flex flex-col gap-1.5 text-caption text-muted">
            {t.project.namePlaceholder}
            <TextInput
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onEnter={handleSubmit}
              disabled={isBusy}
            />
          </label>
          <ProjectDetailsFields value={chosenDetails} onChange={setDetails} disabled={isBusy} />
        </div>
      </div>
      <DialogActions
        confirmLabel={isBusy ? t.common.creating : t.common.create}
        onConfirm={handleSubmit}
        onCancel={onClose}
        isBusy={isBusy}
        isDisabled={!canSubmit}
        error={error === null ? null : translateError(t, error)}
      />
    </Modal>
  );
}
