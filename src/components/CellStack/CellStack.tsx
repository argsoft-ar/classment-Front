import styles from "./CellStack.module.css";

export interface CellStackProps {
  primary?: string;
  secondary?: string;
}

/** Two-line compact table cell (primary label + subtle secondary metadata). */
export function CellStack({ primary, secondary }: CellStackProps) {
  return (
    <div className={styles.stack}>
      {primary && <span className={styles.primary}>{primary}</span>}
      {secondary && <span className={styles.secondary}>{secondary}</span>}
    </div>
  );
}
