import { useId } from "react";
import { Search, X } from "lucide-react";
import styles from "./SearchInput.module.css";

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Buscar...",
  ariaLabel = "Buscar",
}: SearchInputProps) {
  const id = useId();

  return (
    <div className={styles.wrapper}>
      <Search className={styles.icon} size={16} aria-hidden="true" />
      <input
        id={id}
        type="search"
        className={styles.input}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
      />
      {value && (
        <button
          type="button"
          className={styles.clearBtn}
          aria-label="Limpiar búsqueda"
          onClick={() => onChange("")}
        >
          <X size={15} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
