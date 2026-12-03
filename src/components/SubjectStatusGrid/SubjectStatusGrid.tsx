import { useId } from "react";
import { StatusBadge } from "../StatusBadge/StatusBadge";
import { Select, type SelectOption } from "../Select/Select";
import { Button } from "../Button/Button";
import { EmptyState } from "../EmptyState/EmptyState";
import {
  STATUS_LABELS,
  SUBJECT_STATUSES,
  type SubjectStatus,
} from "../StatusBadge/status";
import styles from "./SubjectStatusGrid.module.css";

export interface StatusGridSubject {
  /** Id de la materia */
  id: string;
  /** Nombre de la materia */
  name: string;
  /** Estado visual actual (define color de borde y badge) */
  status: SubjectStatus;
  /** Valor seleccionado en modo edición cuando hay opciones extendidas (ej. APROBADA_EQUIVALENCIA) */
  editValue?: string;
  /** Información complementaria opcional (ej. Nota, Equivalencia) */
  meta?: string;
  /** Resalta la tarjeta cuando hay cambios sin guardar */
  isModified?: boolean;
}

export interface StatusGridGroup {
  /** Año de la carrera (1, 2, 3...) */
  yearLevel: number;
  /** Materias del año */
  subjects: StatusGridSubject[];
}

export interface BulkYearAction {
  value: string;
  label: string;
}

export interface SubjectStatusGridProps {
  /** Materias agrupadas por año */
  groups: StatusGridGroup[];
  /** Habilita la edición del estado por materia */
  editable?: boolean;
  /** Estados seleccionables en modo edición (legacy simple) */
  statusOptions?: SubjectStatus[];
  /** Opciones personalizadas en modo edición (anula statusOptions si se pasa) */
  editOptions?: SelectOption[];
  /** Se invoca al cambiar el estado/valor de una materia (simple) */
  onStatusChange?: (subjectId: string, status: SubjectStatus) => void;
  /** Se invoca al cambiar un valor personalizado en modo edición */
  onEditChange?: (subjectId: string, value: string) => void;
  /** Acciones rápidas por bloque anual (ej. "Todo aprobado") */
  bulkActions?: BulkYearAction[];
  /** Callback al pulsar un atajo masivo en un año */
  onBulkYearAction?: (yearLevel: number, value: string) => void;
  /** Deshabilita los controles (ej. mientras se guarda) */
  disabled?: boolean;
}

export function SubjectStatusGrid({
  groups,
  editable = false,
  statusOptions = SUBJECT_STATUSES,
  editOptions,
  onStatusChange,
  onEditChange,
  bulkActions,
  onBulkYearAction,
  disabled = false,
}: SubjectStatusGridProps) {
  const baseId = useId();

  if (groups.length === 0) {
    return <EmptyState title="No hay materias para mostrar" />;
  }

  const sortedGroups = [...groups].sort((a, b) => a.yearLevel - b.yearLevel);

  const resolvedOptionsFor = (subject: StatusGridSubject): SelectOption[] => {
    const currentValue = subject.editValue ?? subject.status;
    if (editOptions) {
      const hasCurrent = editOptions.some((o) => o.value === currentValue);
      return hasCurrent
        ? editOptions
        : [{ value: currentValue, label: STATUS_LABELS[subject.status] }, ...editOptions];
    }
    const base = statusOptions.includes(subject.status)
      ? statusOptions
      : [subject.status, ...statusOptions];
    return base.map((status) => ({ value: status, label: STATUS_LABELS[status] }));
  };

  const handleChange = (subjectId: string, value: string, options: SelectOption[]) => {
    if (onEditChange) {
      onEditChange(subjectId, value);
      return;
    }
    const found = options.find((opt) => opt.value === value);
    if (found && onStatusChange) {
      onStatusChange(subjectId, found.value as SubjectStatus);
    }
  };

  return (
    <div className={styles.grid}>
      {sortedGroups.map((group) => {
        const headingId = `${baseId}-year-${group.yearLevel}`;
        const total = group.subjects.length;
        const approved = group.subjects.filter((s) => s.status === "APROBADA").length;
        const pct = total > 0 ? Math.round((approved / total) * 100) : 0;

        return (
          <section
            key={group.yearLevel}
            className={styles.group}
            aria-labelledby={headingId}
          >
            <div className={styles.groupHeader}>
              <div className={styles.groupTopRow}>
                <h3 id={headingId} className={styles.groupTitle}>
                  <span>{group.yearLevel}° Año</span>
                  <span className={styles.groupCount}>
                    {total} {total === 1 ? "materia" : "materias"} · {approved}/{total} aprobadas
                  </span>
                </h3>
                {editable && bulkActions && bulkActions.length > 0 && onBulkYearAction && (
                  <div className={styles.bulkBar}>
                    {bulkActions.map((act) => (
                      <Button
                        key={act.value}
                        label={act.label}
                        variant="secondary"
                        size="sm"
                        disabled={disabled}
                        ariaLabel={`${act.label} en ${group.yearLevel}° Año`}
                        onClick={() => onBulkYearAction(group.yearLevel, act.value)}
                      />
                    ))}
                  </div>
                )}
              </div>
              {total > 0 && (
                <div className={styles.progressTrack} aria-hidden="true">
                  <div className={styles.progressFill} style={{ width: `${pct}%` }} />
                </div>
              )}
            </div>

            <ul className={`${styles.list} ${editable ? styles.listEditable : ""}`.trim()}>
              {group.subjects.map((subject) => {
                const options = resolvedOptionsFor(subject);
                const selectedValue = subject.editValue ?? subject.status;
                return (
                  <li
                    key={subject.id}
                    className={`${styles.item} ${styles[`item--${subject.status}`]} ${
                      subject.isModified ? styles.itemModified : ""
                    }`}
                  >
                    <div className={styles.subjectInfo}>
                      <span className={styles.subjectName}>{subject.name}</span>
                      {subject.meta && <span className={styles.subjectMeta}>{subject.meta}</span>}
                    </div>
                    {editable ? (
                      <div className={styles.control}>
                        <Select
                          name={`status-${subject.id}`}
                          label={`Estado de ${subject.name}`}
                          hideLabel
                          size="sm"
                          value={selectedValue}
                          options={options}
                          onChange={(value) => handleChange(subject.id, value, options)}
                          disabled={disabled}
                        />
                      </div>
                    ) : (
                      <StatusBadge status={subject.status} size="sm" />
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
