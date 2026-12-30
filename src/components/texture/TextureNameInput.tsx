import { useTranslation } from "../../i18n/useTranslation";
import { toTextureName } from "../../utils/textureName";
import { TextInput } from "../common/TextInput";

interface TextureNameInputProps {
  value: string;
  onChange: (name: string) => void;
  onEnter?: () => void;
  disabled?: boolean;
  autoFocus?: boolean;
}

/** Campo de nome que ja converte o texto para o que o Minecraft aceita. */
export function TextureNameInput({ onChange, ...rest }: TextureNameInputProps) {
  const t = useTranslation();
  return (
    <TextInput
      {...rest}
      onChange={(e) => onChange(toTextureName(e.target.value))}
      placeholder={t.texture.namePlaceholder}
      aria-label={t.texture.namePlaceholder}
      spellCheck={false}
    />
  );
}
