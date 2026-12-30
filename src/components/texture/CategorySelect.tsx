import { useTranslation } from "../../i18n/useTranslation";
import { CATEGORIES, type CategoryId } from "../../types/texture";
import { Select } from "../common/Select";

interface CategorySelectProps {
  value: CategoryId;
  onChange: (category: CategoryId) => void;
  disabled?: boolean;
}

export function CategorySelect({ value, onChange, disabled }: CategorySelectProps) {
  const t = useTranslation();
  return (
    <Select
      value={value}
      onChange={(e) => onChange(e.target.value as CategoryId)}
      disabled={disabled}
      aria-label={t.texture.categoryLabel}
      options={CATEGORIES.map(({ id }) => ({ value: id, label: t.categories[id] }))}
    />
  );
}
