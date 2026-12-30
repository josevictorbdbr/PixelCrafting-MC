import defaultIcon from "../../assets/default-project-icon.png";

interface ProjectIconProps {
  /** null mostra o icone padrao. */
  url: string | null;
  /** Classe de tamanho do Tailwind. */
  sizeClassName: string;
}

export function ProjectIcon({ url, sizeClassName }: ProjectIconProps) {
  return (
    <img
      src={url ?? defaultIcon}
      alt=""
      draggable={false}
      className={`border border-line bg-canvas object-cover shrink-0 ${url ? "pixelated" : ""} ${sizeClassName}`}
    />
  );
}
