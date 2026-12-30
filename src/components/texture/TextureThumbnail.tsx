import { useState } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import type { TextureSummary } from "../../types/texture";
import { placeholderColor } from "../../utils/placeholderColor";
import { fileName } from "../../utils/textureName";

interface TextureThumbnailProps {
  texture: TextureSummary;
  isSelected: boolean;
  onSelect: () => void;
  onOpen: () => void;
}

/** Miniatura com nome. Um clique seleciona; dois cliques ou Enter abrem. */
export function TextureThumbnail({ texture, isSelected, onSelect, onOpen }: TextureThumbnailProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <button
      type="button"
      title={texture.name}
      aria-pressed={isSelected}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onDoubleClick={onOpen}
      onKeyDown={(e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        onOpen();
      }}
      className="flex flex-col items-center gap-1 w-20 cursor-pointer outline-none group"
    >
      <span
        className={`size-20 p-2 border bg-canvas transition-colors group-focus-visible:border-accent ${
          isSelected ? "border-accent" : "border-line group-hover:border-accent/60"
        }`}
      >
        {imageFailed ? (
          <span className="block size-full" style={{ backgroundColor: placeholderColor(texture.name) }} />
        ) : (
          <img
            src={`${convertFileSrc(texture.path)}?v=${texture.version}`}
            alt=""
            draggable={false}
            className="size-full pixelated object-contain"
            onError={() => setImageFailed(true)}
          />
        )}
      </span>
      <span className={`text-caption truncate w-full text-center ${isSelected ? "text-ink" : "text-muted"}`}>
        {fileName(texture.name)}
      </span>
    </button>
  );
}
