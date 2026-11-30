import type { IInstitutionConfig } from "../../interfaces/institution.interface";
import { formatDateTime } from "../../utils/date.utils";
import styles from "./PrintDocument.module.css";

interface PrintDocumentHeaderProps {
  institution: IInstitutionConfig | null | undefined;
  title: string;
  subtitle?: string;
  emittedAt?: string;
}

export function PrintDocumentHeader({
  institution,
  title,
  subtitle,
  emittedAt,
}: PrintDocumentHeaderProps) {
  const issued = formatDateTime(emittedAt ?? new Date().toISOString());

  return (
    <>
      <header className={styles.header}>
        <div className={styles.institutionBlock}>
          <h1 className={styles.institutionName}>
            {institution?.name ?? "Institución Educativa"}
          </h1>
          <p className={styles.institutionMeta}>
            {[
              institution?.cue ? `CUE: ${institution.cue}` : null,
              institution?.address ?? null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <div className={styles.emittedBlock}>
          <div>Fecha de emisión</div>
          <strong>{issued}</strong>
        </div>
      </header>

      <div className={styles.titleBlock}>
        <h2 className={styles.docTitle}>{title}</h2>
        {subtitle && <p className={styles.docSubtitle}>{subtitle}</p>}
      </div>
    </>
  );
}

export interface SignatureSlot {
  role: string;
  subtitle?: string;
}

export function PrintSignatureBlock({ slots }: { slots: SignatureSlot[] }) {
  return (
    <div className={styles.signatures}>
      {slots.map((slot) => (
        <div key={slot.role} className={styles.signatureSlot}>
          <span className={styles.signatureRole}>{slot.role}</span>
          {slot.subtitle && <span className={styles.signatureSub}>{slot.subtitle}</span>}
        </div>
      ))}
    </div>
  );
}
