import type { InputHTMLAttributes } from "react";

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  onEnter?: () => void;
}

export function TextInput({ onEnter, className = "", ...rest }: TextInputProps) {
  return (
    <input
      type="text"
      onKeyDown={(e) => e.key === "Enter" && onEnter?.()}
      className={`w-full h-[34px] px-3 rounded-sm bg-canvas border border-line text-ink text-body outline-none focus:border-accent disabled:opacity-60 ${className}`}
      {...rest}
    />
  );
}
