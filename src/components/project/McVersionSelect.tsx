import { useMinecraftVersions } from "../../hooks/useMinecraftVersions";
import { Select } from "../common/Select";

interface McVersionSelectProps {
  value: string;
  onChange: (id: string) => void;
  disabled?: boolean;
}

export function McVersionSelect({ value, onChange, disabled }: McVersionSelectProps) {
  const versions = useMinecraftVersions();
  return (
    <Select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled || versions.length === 0}
      options={versions.map(({ id, label }) => ({ value: id, label }))}
    />
  );
}
