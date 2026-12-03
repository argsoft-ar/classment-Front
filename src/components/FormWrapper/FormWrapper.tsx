import React from "react";
import type { LucideIcon } from "lucide-react";
import styles from "./FormWrapper.module.css";

interface FormWrapperProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function FormWrapper({
  title,
  subtitle,
  icon: Icon,
  footer,
  children,
}: FormWrapperProps) {
  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          {Icon && (
            <div className={styles.emblem} aria-hidden="true">
              <Icon size={28} />
            </div>
          )}
          <div className={styles.headerText}>
            <h1 className={styles.title}>{title}</h1>
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>
        </div>
        <div className={styles.body}>{children}</div>
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </div>
  );
}
