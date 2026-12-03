import { ArrowRight, CheckCircle2, Clock, TriangleAlert } from "lucide-react";
import { Button } from "../Button/Button";
import { Callout } from "../Callout/Callout";
import styles from "./DashboardAttentionList.module.css";

export interface AttentionItem {
  id: string;
  tone: "warning" | "info";
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}

export interface DashboardAttentionListProps {
  items: AttentionItem[];
  isLoading?: boolean;
}

export function DashboardAttentionList({
  items,
  isLoading = false,
}: DashboardAttentionListProps) {
  if (isLoading) return null;

  if (items.length === 0) {
    return (
      <Callout
        variant="success"
        title="Todo al día"
        message="No hay cuentas sin contraseña ni mesas sin docente asignado en este momento."
      />
    );
  }

  return (
    <ul className={styles.list}>
      {items.map((item) => {
        const Icon =
          item.tone === "warning"
            ? TriangleAlert
            : item.tone === "info"
              ? Clock
              : CheckCircle2;

        return (
          <li
            key={item.id}
            className={`${styles.item} ${styles[`item--${item.tone}`]}`}
          >
            <div className={styles.left}>
              <span className={styles.icon} aria-hidden="true">
                <Icon size={20} />
              </span>
              <div className={styles.text}>
                <span className={styles.title}>{item.title}</span>
                <span className={styles.description}>{item.description}</span>
              </div>
            </div>
            <div className={styles.action}>
              <Button
                label={item.actionLabel}
                icon={ArrowRight}
                iconPosition="right"
                variant={item.tone === "warning" ? "primary" : "secondary"}
                size="sm"
                onClick={item.onAction}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
