import type { IUserPublic } from "../../interfaces/user.interface";
import { ROLE_LABELS } from "../../types/rbac.types";
import { USER_STATUS_LABELS } from "../../utils/labels.utils";
import { USER_STATUS_BADGE } from "../../utils/status.utils";
import { getUserInitials } from "../../utils/user.utils";
import { StatusBadge } from "../StatusBadge/StatusBadge";
import styles from "./ProfileSummary.module.css";

export interface ProfileSummaryProps {
  user: IUserPublic;
}

export function ProfileSummary({ user }: ProfileSummaryProps) {
  const initials = getUserInitials(user.firstName, user.lastName, user.email);

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.identityRow}>
          <span className={styles.avatar} aria-hidden="true">
            {initials}
          </span>
          <div className={styles.identity}>
            <h3 className={styles.fullName}>
              {user.firstName} {user.lastName}
            </h3>
            <span className={styles.role}>{ROLE_LABELS[user.role]}</span>
          </div>
        </div>
        <StatusBadge
          status={USER_STATUS_BADGE[user.status]}
          label={USER_STATUS_LABELS[user.status]}
          size="sm"
        />
      </div>

      <dl className={styles.grid}>
        <div className={styles.item}>
          <dt className={styles.term}>Correo electrónico</dt>
          <dd className={styles.value}>{user.email}</dd>
        </div>
        <div className={styles.item}>
          <dt className={styles.term}>DNI</dt>
          <dd className={styles.value}>{user.dni}</dd>
        </div>
        {user.careers.length > 0 && (
          <div className={styles.item}>
            <dt className={styles.term}>Carrera y año de ingreso</dt>
            <dd className={styles.value}>
              {user.careers
                .map((c) => `${c.careerName} (Año de ingreso ${c.cohortYear})`)
                .join(" · ")}
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}
