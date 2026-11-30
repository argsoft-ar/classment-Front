import { useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import { Button } from "../Button/Button";
import { Callout } from "../Callout/Callout";
import styles from "./PrintPreviewModal.module.css";

export interface PrintPreviewModalProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  /** Optional informational banner shown only in screen preview (hidden on print). */
  notice?: string | null;
  children: ReactNode;
}

/**
 * Full-page A4 print preview portal. On screen it shows a clean preview sheet with toolbar;
 * on `@media print` it hides the app root and prints only the sheet with native pagination.
 */
export function PrintPreviewModal({
  isOpen,
  title,
  onClose,
  notice,
  children,
}: PrintPreviewModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;
    document.body.classList.add(styles.bodyLocked, "classment-print-active");
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.classList.remove(styles.bodyLocked, "classment-print-active");
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.toolbar}>
        <h2 id={titleId} className={styles.toolbarTitle}>
          {title}
        </h2>
        <div className={styles.toolbarActions}>
          <Button
            label="Imprimir / Guardar PDF"
            icon={Printer}
            size="sm"
            onClick={() => window.print()}
          />
          <Button
            label="Cerrar"
            icon={X}
            variant="secondary"
            size="sm"
            onClick={onClose}
          />
        </div>
      </div>

      {notice && (
        <div className={styles.noticeWrap}>
          <Callout variant="info" message={notice} />
        </div>
      )}

      <div className={styles.sheetContainer}>
        <article className={styles.sheet}>{children}</article>
      </div>
    </div>,
    document.body,
  );
}
