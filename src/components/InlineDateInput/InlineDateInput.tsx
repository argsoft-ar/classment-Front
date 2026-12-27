import styles from "./InlineDateInput.module.css";

export interface InlineDateInputProps {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  disabled?: boolean;
  isDirty?: boolean;
  placeholder?: string;
}

export function InlineDateInput({
  value,
  onChange,
  ariaLabel,
  disabled = false,
  isDirty = false,
  placeholder,
}: InlineDateInputProps) {
  return (
    <input
      type="datetime-local"
      className={`${styles.input} ${isDirty ? styles.inputDirty : ""}`.trim()}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={ariaLabel}
      disabled={disabled}
      placeholder={placeholder}
    />
  );
}
