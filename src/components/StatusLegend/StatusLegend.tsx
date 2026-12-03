import { useState } from "react";
import { ChevronDown, ChevronUp, HelpCircle } from "lucide-react";
import { StatusBadge } from "../StatusBadge/StatusBadge";
import type { BadgeStatus } from "../StatusBadge/status";
import styles from "./StatusLegend.module.css";

interface LegendEntry {
  status: BadgeStatus;
  meaning: string;
}

const ENTRIES: LegendEntry[] = [
  {
    status: "APROBADA",
    meaning: "Materia acreditada por promoción, examen final o equivalencia.",
  },
  {
    status: "REGULARIZADA",
    meaning: "Cursada aprobada: solo te falta rendir el examen final.",
  },
  {
    status: "CURSANDO",
    meaning: "Inscripción activa durante el cuatrimestre o período actual.",
  },
  {
    status: "SIN_CURSAR",
    meaning: "Todavía no iniciaste esta materia.",
  },
  {
    status: "LIBRE",
    meaning: "Perdiste la regularidad; podés rendirla como alumno libre o recursarla.",
  },
  {
    status: "DESAPROBADA",
    meaning: "No alcanzaste la nota mínima requerida en la última evaluación.",
  },
];

export function StatusLegend() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span className={styles.toggleLeft}>
          <HelpCircle size={16} aria-hidden="true" className={styles.icon} />
          <span>¿Qué significa cada estado?</span>
        </span>
        {isOpen ? (
          <ChevronUp size={16} aria-hidden="true" />
        ) : (
          <ChevronDown size={16} aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <ul className={styles.list}>
          {ENTRIES.map((entry) => (
            <li key={entry.status} className={styles.item}>
              <StatusBadge status={entry.status} size="sm" />
              <span className={styles.meaning}>{entry.meaning}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
