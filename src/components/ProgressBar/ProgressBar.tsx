import { useId } from "react";
import styles from "./ProgressBar.module.css";

export interface ProgressBarProps {
  value: number;
  max: number;
  label?: string;
  sublabel?: string;
  tone?: "primary" | "success" | "warning" | "danger";
  size?: "sm" | "md" | "lg";
  showPercentage?: boolean;
}

export function ProgressBar({
  value,
  max,
  label,
  sublabel,
  tone = "primary",
  size = "md",
  showPercentage = true,
}: ProgressBarProps) {
  const labelId = useId();
  const safeMax = max > 0 ? max : 1;
  const clampedValue = Math.max(0, Math.min(value, safeMax));
  const percentage = max > 0 ? Math.round((clampedValue / safeMax) * 100) : 0;

  return (
    <div className={styles.wrapper}>
      {(label || showPercentage || sublabel) && (
        <div className={styles.header}>
          <div className={styles.labels}>
            {label && (
              <span id={labelId} className={styles.label}>
                {label}
              </span>
            )}
            {sublabel && <span className={styles.sublabel}>{sublabel}</span>}
          </div>
          {showPercentage && (
            <span className={`${styles.percentage} ${styles[`percentage--${tone}`]}`}>
              {percentage}%
            </span>
          )}
        </div>
      )}

      <div
        role="progressbar"
        aria-labelledby={label ? labelId : undefined}
        aria-label={!label ? "Progreso" : undefined}
        aria-valuenow={clampedValue}
        aria-valuemin={0}
        aria-valuemax={max > 0 ? max : 0}
        className={`${styles.track} ${styles[`track--${size}`]}`}
      >
        <div
          className={`${styles.fill} ${styles[`fill--${tone}`]}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
