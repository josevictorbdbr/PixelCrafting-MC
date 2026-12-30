import { useTranslation } from "../../i18n/useTranslation";
import { parseSide } from "../../utils/textureSize";
import { TextInput } from "../common/TextInput";

interface SizeFieldsProps {
  /** Texto livre: corrigir a cada tecla impediria digitar "128". */
  width: string;
  height: string;
  min: number;
  onChange: (width: string, height: string) => void;
  onEnter: () => void;
  disabled?: boolean;
}

/** Largura e altura digitadas. */
export function SizeFields({ width, height, min, onChange, onEnter, disabled }: SizeFieldsProps) {
  const t = useTranslation();
  const fields = [
    { label: t.editor.widthLabel, text: width, setText: (text: string) => onChange(text, height) },
    { label: t.editor.heightLabel, text: height, setText: (text: string) => onChange(width, text) },
  ];

  return (
    <div className="grid grid-cols-2 gap-2">
      {fields.map(({ label, text, setText }) => {
        const isInvalid = parseSide(text, min) === null;
        return (
          <label key={label} className="flex flex-col gap-1 text-caption text-muted">
            {label}
            <TextInput
              inputMode="numeric"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onEnter={onEnter}
              disabled={disabled}
              aria-invalid={isInvalid}
              className={isInvalid ? "border-red-400" : ""}
            />
          </label>
        );
      })}
    </div>
  );
}
