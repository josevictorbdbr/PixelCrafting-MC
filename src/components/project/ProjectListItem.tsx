import { FolderOpen, Pencil, Trash2 } from "lucide-react";
import { useProjectIcon } from "../../hooks/useProjectIcon";
import { useTranslation } from "../../i18n/useTranslation";
import type { ProjectSummary } from "../../types/project";
import { formatDate } from "../../utils/formatDate";
import { IconButton } from "../common/IconButton";
import { ProjectIcon } from "./ProjectIcon";

interface ProjectListItemProps {
  project: ProjectSummary;
  /** Muda depois de uma edicao, para reler o icone. */
  iconRefreshKey: number;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** Uma linha da lista. Dois cliques ou Enter abrem; as acoes ficam na propria linha. */
export function ProjectListItem({ project, iconRefreshKey, onOpen, onEdit, onDelete }: ProjectListItemProps) {
  const t = useTranslation();
  const iconUrl = useProjectIcon(project.id, iconRefreshKey);

  return (
    <li className="flex items-center gap-1 pr-3 border-l-2 border-transparent hover:bg-panel/60 focus-within:border-accent focus-within:bg-panel transition-colors">
      <button
        type="button"
        onDoubleClick={onOpen}
        onKeyDown={(e) => e.key === "Enter" && onOpen()}
        className="flex-1 min-w-0 flex items-center gap-3 px-4 py-3 text-left outline-none cursor-pointer"
      >
        <ProjectIcon url={iconUrl} sizeClassName="size-8" />
        <span className="flex-1 min-w-0 text-body text-ink truncate">{project.name}</span>
        <span className="text-caption text-muted shrink-0">Minecraft {project.mcVersion}</span>
        <span className="text-caption text-muted shrink-0">{t.project.modifiedOn(formatDate(project.updatedAt))}</span>
      </button>
      <IconButton icon={<FolderOpen size={16} />} label={t.home.openProjectButton} onClick={onOpen} />
      <IconButton icon={<Pencil size={16} />} label={t.project.editProjectButton} onClick={onEdit} />
      <IconButton icon={<Trash2 size={16} />} label={t.home.deleteProjectButton} onClick={onDelete} />
    </li>
  );
}
