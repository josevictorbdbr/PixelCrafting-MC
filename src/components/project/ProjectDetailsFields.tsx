import { useTranslation } from "../../i18n/useTranslation";
import { PACK_RESOLUTIONS, type ProjectDetails } from "../../types/project";
import { Select } from "../common/Select";
import { McVersionSelect } from "./McVersionSelect";

interface ProjectDetailsFieldsProps {
  value: ProjectDetails;
  onChange: (details: ProjectDetails) => void;
  disabled?: boolean;
}

/** Versao, resolucao e descricao. Usado ao criar e ao editar um projeto. */
export function ProjectDetailsFields({ value, onChange, disabled }: ProjectDetailsFieldsProps) {
  const t = useTranslation();
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-caption text-muted">
          {t.project.versionLabel}
          <McVersionSelect
            value={value.mcVersion}
            onChange={(mcVersion) => onChange({ ...value, mcVersion })}
            disabled={disabled}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-caption text-muted">
          {t.project.resolutionLabel}
          <Select
            value={String(value.resolution)}
            onChange={(e) => onChange({ ...value, resolution: Number(e.target.value) })}
            disabled={disabled}
            options={PACK_RESOLUTIONS.map((size) => ({ value: String(size), label: `${size}x${size}` }))}
          />
        </label>
      </div>
      <label className="flex flex-col gap-1.5 text-caption text-muted">
        {t.project.descriptionLabel}
        <textarea
          value={value.description}
          onChange={(e) => onChange({ ...value, description: e.target.value })}
          placeholder={t.project.descriptionPlaceholder}
          disabled={disabled}
          rows={3}
          className="w-full px-3 py-2 rounded-sm bg-canvas border border-line text-ink text-body outline-none focus:border-accent disabled:opacity-60 resize-none"
        />
      </label>
      <p className="text-caption text-muted">{t.project.detailsNote}</p>
    </>
  );
}
