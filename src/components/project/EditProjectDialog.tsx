import { useState } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import { useProjectIcon } from "../../hooks/useProjectIcon";
import { translateError } from "../../i18n/errors";
import { useTranslation } from "../../i18n/useTranslation";
import { removeProjectIcon, setProjectIcon, updateProject } from "../../services/projectService";
import type { ProjectDetails, ProjectManifest } from "../../types/project";
import { DialogActions } from "../common/DialogActions";
import { Modal } from "../common/Modal";
import { ProjectDetailsFields } from "./ProjectDetailsFields";
import { ProjectIconField } from "./ProjectIconField";

interface EditProjectDialogProps {
  project: ProjectManifest;
  onClose: () => void;
  onUpdated: (project: ProjectManifest) => void;
}

/** O que fazer com o icone ao salvar: trocar pelo arquivo, remover, ou nada. */
type IconChange = { path: string } | "remove" | null;

export function EditProjectDialog({ project, onClose, onUpdated }: EditProjectDialogProps) {
  const t = useTranslation();
  const savedIconUrl = useProjectIcon(project.id);
  const [details, setDetails] = useState<ProjectDetails>({
    description: project.description,
    mcVersion: project.mcVersion,
    resolution: project.resolution,
  });
  const [iconChange, setIconChange] = useState<IconChange>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  let previewUrl = savedIconUrl;
  if (iconChange === "remove") previewUrl = null;
  else if (iconChange) previewUrl = convertFileSrc(iconChange.path);

  const handleSave = async () => {
    setIsBusy(true);
    setError(null);
    try {
      const updated = await updateProject(project.id, details);
      if (iconChange === "remove") await removeProjectIcon(project.id);
      else if (iconChange) await setProjectIcon(project.id, iconChange.path);
      onUpdated(updated);
      onClose();
    } catch (err) {
      setError(err);
      setIsBusy(false);
    }
  };

  return (
    <Modal title={t.project.editProjectDialogTitle} onClose={onClose} isBusy={isBusy} widthClassName="w-[34rem]">
      <div className="flex gap-5">
        <ProjectIconField
          url={previewUrl}
          onChoose={(path) => setIconChange({ path })}
          onRemove={() => setIconChange("remove")}
          disabled={isBusy}
        />
        <div className="flex-1 min-w-0 flex flex-col gap-3">
          <ProjectDetailsFields value={details} onChange={setDetails} disabled={isBusy} />
        </div>
      </div>
      <DialogActions
        confirmLabel={isBusy ? t.common.saving : t.common.save}
        onConfirm={handleSave}
        onCancel={onClose}
        isBusy={isBusy}
        error={error === null ? null : translateError(t, error)}
      />
    </Modal>
  );
}
