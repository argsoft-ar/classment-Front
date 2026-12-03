import { TagList, type TagItem } from "../TagList/TagList";
import type { ICorrelativeSummary } from "../../interfaces/subject.interface";
import { REQUIRED_STATUS_LABELS } from "../../utils/labels.utils";
import styles from "./CorrelativeSummary.module.css";

export interface CorrelativeSummaryProps {
  correlatives: ICorrelativeSummary[];
}

export function CorrelativeSummary({ correlatives }: CorrelativeSummaryProps) {
  if (correlatives.length === 0) {
    return <span className={styles.empty}>Sin correlativas</span>;
  }

  const toTag = (c: ICorrelativeSummary): TagItem => ({
    label: `${c.requiredSubjectName} · ${REQUIRED_STATUS_LABELS[c.requiredStatus]}`,
    tone: c.requiredStatus === "APROBADA" ? "success" : "warning",
  });

  const forCursada = correlatives.filter((c) => c.appliesTo === "CURSADA").map(toTag);
  const forFinal = correlatives.filter((c) => c.appliesTo === "FINAL").map(toTag);

  return (
    <div className={styles.groups}>
      {forCursada.length > 0 && (
        <div className={styles.group}>
          <span className={styles.groupLabel}>Para cursar:</span>
          <TagList items={forCursada} ariaLabel="Correlativas para cursar" />
        </div>
      )}
      {forFinal.length > 0 && (
        <div className={styles.group}>
          <span className={styles.groupLabel}>Para rendir final:</span>
          <TagList items={forFinal} ariaLabel="Correlativas para rendir final" />
        </div>
      )}
    </div>
  );
}
