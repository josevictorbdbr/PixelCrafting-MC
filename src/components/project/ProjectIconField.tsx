import { open } from "@tauri-apps/plugin-dialog";
import { useTranslation } from "../../i18n/useTranslation";
import { Button } from "../common/Button";
import { ProjectIcon } from "./ProjectIcon";

interface ProjectIconFieldProps {
  url: string | null;
  onChoose: (path: string) => void;
  onRemove: () => void;
  disabled?: boolean;
}

/** Previa do icone com os botoes de trocar e voltar ao padrao. */
export function ProjectIconField({ url, onChoose, onRemove, disabled }: ProjectIconFieldProps) {
  const t = useTranslation();

  const handleChoose = async () => {
    const path = await open({
      multiple: false,
      filters: [{ name: t.texture.pngFilterName, extensions: ["png"] }],
    });
    if (path) onChoose(path);
  };

  return (
    <div className="flex flex-col items-center gap-2 w-32 shrink-0">
      <ProjectIcon url={url} sizeClassName="size-32" />
      <Button onClick={handleChoose} disabled={disabled} className="w-full justify-center">
        {t.project.chooseIconButton}
      </Button>
      {url && (
        <Button variant="ghost" onClick={onRemove} disabled={disabled} className="w-full justify-center">
          {t.project.removeIconButton}
        </Button>
      )}
    </div>
  );
}
