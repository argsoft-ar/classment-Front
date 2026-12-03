import { Calendar, Eye, Power } from "lucide-react";
import type { PeriodRow } from "../../hooks/usePeriodsManagement";
import { ActionMenu } from "../ActionMenu/ActionMenu";
import { Button } from "../Button/Button";
import { EmptyState } from "../EmptyState/EmptyState";
import { LoadingState } from "../LoadingState/LoadingState";
import { StatusBadge } from "../StatusBadge/StatusBadge";
import { formatDateTime } from "../../utils/date.utils";
import { callLabel, PERIOD_TYPE_LABELS } from "../../utils/labels.utils";
import {
  formatPeriodStatusLabel,
  PERIOD_STATE_BADGE,
} from "../../utils/period.utils";
import styles from "./PeriodCards.module.css";

export interface PeriodCardsProps {
  periods: PeriodRow[];
  isLoading?: boolean;
  onViewOfferings: (period: PeriodRow) => void;
  onToggleActive: (period: PeriodRow) => void;
}

export function PeriodCards({
  periods,
  isLoading = false,
  onViewOfferings,
  onToggleActive,
}: PeriodCardsProps) {
  if (isLoading) {
    return <LoadingState message="Cargando períodos de inscripción..." />;
  }

  if (periods.length === 0) {
    return (
      <EmptyState
        title="Todavía no hay períodos cargados"
        description="Creá un período de cursadas o mesas de examen final para empezar a agregar materias."
      />
    );
  }

  return (
    <ul className={styles.grid}>
      {periods.map((period) => {
        const badge = PERIOD_STATE_BADGE[period.state];
        const statusLabel = formatPeriodStatusLabel(period);
        const offeringsCount = period._count?.offerings ?? 0;
        const typeMeta =
          period.type === "FINAL" && period.callNumber
            ? `${PERIOD_TYPE_LABELS[period.type]} · ${callLabel(period.callNumber)}`
            : PERIOD_TYPE_LABELS[period.type];

        return (
          <li
            key={period.id}
            className={`${styles.card} ${styles[`card--${period.state}`]}`}
          >
            <div className={styles.topRow}>
              <StatusBadge status={badge.status} label={statusLabel} size="sm" />
              <span className={styles.cycleTag}>Ciclo {period.academicYear}</span>
            </div>

            <div className={styles.titleBlock}>
              <span className={styles.typeLabel}>{typeMeta}</span>
              <h3 className={styles.title}>{period.name}</h3>
            </div>

            <div className={styles.datesBox}>
              <div className={styles.dateRow}>
                <Calendar size={14} aria-hidden="true" className={styles.dateIcon} />
                <span>
                  Apertura: <strong>{formatDateTime(period.startsAt)}</strong>
                </span>
              </div>
              <div className={styles.dateRow}>
                <Calendar size={14} aria-hidden="true" className={styles.dateIcon} />
                <span>
                  Cierre: <strong>{formatDateTime(period.endsAt)}</strong>
                </span>
              </div>
            </div>

            <div className={styles.actions}>
              <Button
                label={`Ver materias / mesas (${offeringsCount})`}
                icon={Eye}
                variant={period.state === "OPEN" ? "primary" : "secondary"}
                size="sm"
                onClick={() => onViewOfferings(period)}
              />
              <ActionMenu
                ariaLabel={`Más acciones para ${period.name}`}
                items={[
                  {
                    id: "toggle",
                    label: period.isActive ? "Desactivar período" : "Reactivar período",
                    icon: Power,
                    variant: period.isActive ? "danger" : "default",
                    onClick: () => onToggleActive(period),
                  },
                ]}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
