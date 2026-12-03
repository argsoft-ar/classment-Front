import { Check } from "lucide-react";
import { Button } from "../Button/Button";
import styles from "./Stepper.module.css";

export interface StepperStep {
  id: string;
  title: string;
  description?: string;
  status: "done" | "current" | "pending";
  actionLabel?: string;
  onAction?: () => void;
}

export interface StepperProps {
  steps: StepperStep[];
  orientation?: "horizontal" | "vertical";
  ariaLabel?: string;
}

export function Stepper({
  steps,
  orientation = "horizontal",
  ariaLabel = "Pasos",
}: StepperProps) {
  return (
    <ol
      className={`${styles.list} ${styles[`list--${orientation}`]}`}
      aria-label={ariaLabel}
    >
      {steps.map((step, index) => (
        <li
          key={step.id}
          aria-current={step.status === "current" ? "step" : undefined}
          className={`${styles.step} ${styles[`step--${step.status}`]}`}
        >
          <span className={styles.marker} aria-hidden="true">
            {step.status === "done" ? <Check size={16} /> : index + 1}
          </span>
          <div className={styles.body}>
            <span className={styles.title}>{step.title}</span>
            {step.description && (
              <span className={styles.description}>{step.description}</span>
            )}
            {step.actionLabel && step.onAction && (
              <div className={styles.action}>
                <Button
                  label={step.actionLabel}
                  variant={step.status === "current" ? "primary" : "secondary"}
                  size="sm"
                  onClick={step.onAction}
                />
              </div>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
