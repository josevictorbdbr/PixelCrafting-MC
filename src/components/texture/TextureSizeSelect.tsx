import type { TextureSizeState } from "../../hooks/useTextureSize";
import { useTranslation } from "../../i18n/useTranslation";
import { sizeLabel } from "../../utils/textureSize";
import { Select } from "../common/Select";
import { SizeFields } from "./SizeFields";

const CUSTOM = "custom";

interface TextureSizeSelectProps {
  state: TextureSizeState;
  onEnter: () => void;
  disabled?: boolean;
}

/** Resolucoes prontas para a textura, ou largura e altura digitadas. */
export function TextureSizeSelect({ state, onEnter, disabled }: TextureSizeSelectProps) {
  const t = useTranslation();
  const { choices, isCustom, size, customWidth, customHeight, minSide, pick, setCustom } = state;

  const handleSelect = (value: string) => {
    if (value !== CUSTOM) pick(value);
    else if (size) setCustom(String(size.width), String(size.height));
  };

  return (
    <>
      <label className="flex flex-col gap-1 text-caption text-muted">
        {t.texture.resolutionLabel}
        <Select
          value={isCustom || !size ? CUSTOM : sizeLabel(size)}
          onChange={(e) => handleSelect(e.target.value)}
          disabled={disabled}
          options={[
            ...choices.map((choice) => ({ value: sizeLabel(choice), label: sizeLabel(choice) })),
            { value: CUSTOM, label: t.texture.customResolution },
          ]}
        />
      </label>
      {isCustom && (
        <SizeFields
          width={customWidth}
          height={customHeight}
          min={minSide}
          onChange={setCustom}
          onEnter={onEnter}
          disabled={disabled}
        />
      )}
    </>
  );
}
