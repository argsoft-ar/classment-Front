import { Calendar, ClipboardCheck, FileText, Users } from "lucide-react";
import type { IOffering } from "../../interfaces/offering.interface";
import { Button } from "../Button/Button";
import { EmptyState } from "../EmptyState/EmptyState";
import { ProgressBar } from "../ProgressBar/ProgressBar";
import { StatusBadge } from "../StatusBadge/StatusBadge";
import { formatDateTime } from "../../utils/date.utils";
import {
  PERIOD_TYPE_LABELS,
  formatPeriodTitle,
  yearLabel,
} from "../../utils/labels.utils";
import styles from "./TeacherOfferingCards.module.css";

export interface TeacherOfferingCardsProps {
  offerings: IOffering[];
  onOpenActa: (offeringId: string) => void;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function TeacherOfferingCards({
  offerings,
  onOpenActa,
  emptyTitle = "No tenés materias ni mesas asignadas",
  emptyDescription = "Cuando Dirección te asigne cursadas o mesas de examen vas a verlas acá.",
}: TeacherOfferingCardsProps) {
  if (offerings.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <ul className={styles.grid}>
      {offerings.map((offering) => {
        const total = offering._count.enrollments;
        const closed = offering.closedEnrollmentsCount ?? 0;
        const pending = Math.max(0, total - closed);
        const hasPending = pending > 0;
        const isComplete = total > 0 && pending === 0;

        return (
          <li
            key={offering.id}
            className={`${styles.card} ${
              hasPending ? styles.cardPending : isComplete ? styles.cardDone : ""
            }`.trim()}
          >
            <div className={styles.header}>
              <div className={styles.badges}>
                <StatusBadge
                  status={offering.period.type === "FINAL" ? "REGULARIZADA" : "CURSANDO"}
                  label={PERIOD_TYPE_LABELS[offering.period.type]}
                  size="sm"
                />
                <span className={styles.yearTag}>{yearLabel(offering.subject.yearLevel)}</span>
              </div>
              <h3 className={styles.title}>{offering.subject.name}</h3>
              <p className={styles.period}>{formatPeriodTitle(offering.period)}</p>
            </div>

            <div className={styles.meta}>
              {offering.examDate && (
                <span className={styles.metaRow}>
                  <Calendar size={14} aria-hidden="true" />
                  <span>Fecha de mesa: {formatDateTime(offering.examDate)}</span>
                </span>
              )}
              <span className={styles.metaRow}>
                <Users size={14} aria-hidden="true" />
                <span>
                  {total === 0
                    ? "Todavía sin alumnos inscriptos"
                    : `${total} ${total === 1 ? "alumno inscripto" : "alumnos inscriptos"}`}
                </span>
              </span>
            </div>

            <div className={styles.progressBox}>
              {total === 0 ? (
                <span className={styles.noStudentsHint}>Sin notas por cargar</span>
              ) : hasPending ? (
                <ProgressBar
                  value={closed}
                  max={total}
                  label={`Faltan cargar ${pending} de ${total} notas`}
                  tone="warning"
                  size="sm"
                />
              ) : (
                <ProgressBar
                  value={closed}
                  max={total}
                  label={`✓ Acta completa (${closed}/${total})`}
                  tone="success"
                  size="sm"
                />
              )}
            </div>

            <div className={styles.footer}>
              <Button
                label={hasPending ? "Cargar notas" : "Ver / Imprimir acta"}
                icon={hasPending ? ClipboardCheck : FileText}
                variant={hasPending ? "primary" : "secondary"}
                size="md"
                fullWidth
                ariaLabel={`${hasPending ? "Cargar notas" : "Ver o imprimir acta"} de ${offering.subject.name}`}
                onClick={() => onOpenActa(offering.id)}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
