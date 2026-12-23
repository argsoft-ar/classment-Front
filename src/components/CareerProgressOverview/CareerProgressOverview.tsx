import type { IProgressSummary } from "../../interfaces/academic-record.interface";
import { buildProgressItems } from "../../utils/progress.utils";
import { PageSection } from "../PageSection/PageSection";
import { ProgressBar } from "../ProgressBar/ProgressBar";
import { ProgressSummary } from "../ProgressSummary/ProgressSummary";
import { Stack } from "../Stack/Stack";

export interface CareerProgressOverviewProps {
  title: string;
  summary: IProgressSummary;
  ariaLabel?: string;
  size?: "md" | "lg";
}

export function CareerProgressOverview({
  title,
  summary,
  ariaLabel = "Resumen de avance académico",
  size = "lg",
}: CareerProgressOverviewProps) {
  const completionPct =
    summary.total > 0 ? Math.round((summary.aprobadas / summary.total) * 100) : 0;

  return (
    <PageSection variant="surface" title={title}>
      <Stack gap="md">
        <ProgressBar
          value={summary.aprobadas}
          max={summary.total}
          label={`${completionPct}% de la carrera completada`}
          sublabel={`${summary.aprobadas} de ${summary.total} materias aprobadas`}
          tone="success"
          size={size}
        />
        <ProgressSummary items={buildProgressItems(summary)} ariaLabel={ariaLabel} />
      </Stack>
    </PageSection>
  );
}
