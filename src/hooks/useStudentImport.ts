import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAsyncData } from "./useAsyncData";
import { useConfirm } from "./useConfirm";
import { useNotify } from "./useNotify";
import { careersService } from "../services/careers.service";
import { usersService } from "../services/users.service";
import { ROUTES } from "../config/navigation.config";
import { downloadStudentsCsvTemplate, parseStudentsCsv } from "../utils/csv.utils";
import { getErrorMessage } from "../utils/error.utils";
import type {
  IStudentImportResult,
  IStudentImportRowResult,
  StudentImportRowDto,
} from "../interfaces/user.interface";
import type { FilterBarGroup } from "../components/FilterBar/FilterBar";
import type { ProgressItem } from "../components/ProgressSummary/ProgressSummary";
import type { ImportPasswordMode } from "../components/StudentImportConfig/StudentImportConfig";

type RowStatusFilter = "ALL" | "VALID" | "SKIPPED";

const CURRENT_YEAR = new Date().getFullYear();

function parseValidCohort(raw: string): number | null {
  if (!/^\d{4}$/.test(raw.trim())) return null;
  const n = Number.parseInt(raw.trim(), 10);
  return n >= 1990 && n <= 2100 ? n : null;
}

export function useStudentImport() {
  const navigate = useNavigate();
  const notify = useNotify();
  const confirm = useConfirm();

  const { data: careersData, isLoading: isLoadingCareers, error: careersError } = useAsyncData(
    careersService.getAll,
  );
  const careers = useMemo(() => careersData ?? [], [careersData]);

  const [selectedCareerId, setSelectedCareerId] = useState("");
  const [defaultCohortYear, setDefaultCohortYear] = useState(String(CURRENT_YEAR));
  const [passwordMode, setPasswordMode] = useState<ImportPasswordMode>("COMMON");
  const [initialPassword, setInitialPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<StudentImportRowDto[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);

  const [preview, setPreview] = useState<IStudentImportResult | null>(null);
  const [finalResult, setFinalResult] = useState<IStudentImportResult | null>(null);
  const [usedCommonPassword, setUsedCommonPassword] = useState<string | null>(null);
  const [rowFilter, setRowFilter] = useState<RowStatusFilter>("ALL");
  const [isValidating, setIsValidating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // Derived selection: auto-selects when there is only one active career.
  const careerId = selectedCareerId || (careers.length === 1 ? careers[0].id : "");

  const runDryRun = useCallback(
    async (rows: StudentImportRowDto[], targetCareerId: string, cohort: number | null) => {
      if (!targetCareerId || cohort === null || rows.length === 0) return;
      setIsValidating(true);
      setParseError(null);
      try {
        const res = await usersService.importStudents({
          careerId: targetCareerId,
          defaultCohortYear: cohort,
          dryRun: true,
          rows,
        });
        setPreview(res);
        setFinalResult(null);
        setRowFilter("ALL");
      } catch (err) {
        setPreview(null);
        const message = getErrorMessage(err, "No se pudo validar el archivo CSV.");
        setParseError(message);
        notify(message, "error", 6000);
      } finally {
        setIsValidating(false);
      }
    },
    [notify],
  );

  const handleCareerChange = (nextCareerId: string) => {
    setSelectedCareerId(nextCareerId);
    setFinalResult(null);
    if (parsedRows.length > 0 && nextCareerId) {
      void runDryRun(parsedRows, nextCareerId, parseValidCohort(defaultCohortYear));
    }
  };

  const handleCohortChange = (nextCohort: string) => {
    setDefaultCohortYear(nextCohort);
    setFinalResult(null);
    const valid = parseValidCohort(nextCohort);
    if (parsedRows.length > 0 && careerId && valid !== null) {
      void runDryRun(parsedRows, careerId, valid);
    }
  };

  const handleFileSelected = async (file: File) => {
    setFinalResult(null);
    setUsedCommonPassword(null);
    setPreview(null);
    setParseError(null);

    try {
      const text = await file.text();
      const parsed = parseStudentsCsv(text);
      if (parsed.error) {
        setFileName(file.name);
        setParsedRows([]);
        setParseError(parsed.error);
        return;
      }
      setFileName(file.name);
      setParsedRows(parsed.rows);
      if (!careerId) {
        setParseError("Seleccioná la carrera destino para validar las filas.");
        return;
      }
      const cohort = parseValidCohort(defaultCohortYear);
      if (cohort === null) {
        setParseError("Ingresá un año de ingreso por defecto válido (1990–2100).");
        return;
      }
      await runDryRun(parsed.rows, careerId, cohort);
    } catch {
      setParseError("No se pudo leer el archivo seleccionado.");
    }
  };

  const clearFile = () => {
    setFileName(null);
    setParsedRows([]);
    setParseError(null);
    setPreview(null);
    setFinalResult(null);
    setUsedCommonPassword(null);
    setRowFilter("ALL");
  };

  const executeImport = async (): Promise<void> => {
    const cohort = parseValidCohort(defaultCohortYear);
    if (!careerId || cohort === null || parsedRows.length === 0) return;
    setIsImporting(true);
    try {
      const pwd = passwordMode === "COMMON" ? initialPassword : null;
      const result = await usersService.importStudents({
        careerId,
        defaultCohortYear: cohort,
        initialPassword: pwd,
        dryRun: false,
        rows: parsedRows,
      });
      setFinalResult(result);
      setPreview(result);
      setUsedCommonPassword(pwd);
      notify(
        `Importación completada: ${result.createdCount} ${
          result.createdCount === 1 ? "alumno creado" : "alumnos creados"
        }`,
        "success",
      );
    } catch (err) {
      notify(getErrorMessage(err, "No se pudo completar la importación."), "error", 6000);
    } finally {
      setIsImporting(false);
    }
  };

  const requestImport = () => {
    if (!preview || preview.summary.valid === 0) return;
    if (!careerId) {
      notify("Seleccioná una carrera destino.", "error");
      return;
    }
    if (parseValidCohort(defaultCohortYear) === null) {
      notify("Ingresá un año de ingreso por defecto válido (1990–2100).", "error");
      return;
    }
    if (passwordMode === "COMMON") {
      if (initialPassword.length < 8) {
        setPasswordError("La contraseña inicial común debe tener al menos 8 caracteres.");
        return;
      }
      if (initialPassword.length > 72) {
        setPasswordError("La contraseña no puede superar los 72 caracteres.");
        return;
      }
    }
    setPasswordError(null);

    const careerName = careers.find((c) => c.id === careerId)?.name ?? "la carrera seleccionada";
    const skipped = preview.summary.total - preview.summary.valid;
    const accessSummary =
      passwordMode === "COMMON"
        ? "quedarán Activos con la contraseña inicial común definida"
        : "quedarán en estado «Sin contraseña» para activar luego";

    confirm.request({
      title: "Confirmar importación masiva",
      message: `Se crearán ${preview.summary.valid} ${
        preview.summary.valid === 1 ? "alumno" : "alumnos"
      } en ${careerName} (plan ${preview.studyPlanCode}), que ${accessSummary}.${
        skipped > 0
          ? ` Se omitirán ${skipped} ${skipped === 1 ? "fila" : "filas"} con errores o duplicadas.`
          : ""
      }`,
      confirmLabel: `Importar ${preview.summary.valid} ${preview.summary.valid === 1 ? "alumno" : "alumnos"}`,
      onConfirm: executeImport,
    });
  };

  const activeReport = finalResult ?? preview;
  const skippedCount = activeReport
    ? activeReport.summary.invalid +
      activeReport.summary.duplicateInFile +
      activeReport.summary.duplicateInDb
    : 0;

  const summaryItems: ProgressItem[] = activeReport
    ? [
        { label: "Total filas", value: activeReport.summary.total },
        {
          label: finalResult ? "Creados" : "Válidas para importar",
          value: finalResult ? finalResult.createdCount : activeReport.summary.valid,
          status: "APROBADA",
        },
        {
          label: "Duplicadas (DB / archivo)",
          value: activeReport.summary.duplicateInDb + activeReport.summary.duplicateInFile,
          status: "REGULARIZADA",
        },
        {
          label: "Con error de formato",
          value: activeReport.summary.invalid,
          status: "DESAPROBADA",
        },
      ]
    : [];

  const filterGroups: FilterBarGroup[] = activeReport
    ? [
        {
          id: "import-status",
          label: "Filas",
          value: rowFilter,
          onChange: (v) => setRowFilter(v as RowStatusFilter),
          options: [
            { value: "ALL", label: "Todas", count: activeReport.summary.total },
            { value: "VALID", label: "Válidas", count: activeReport.summary.valid },
            { value: "SKIPPED", label: "Omitidas / Errores", count: skippedCount },
          ],
        },
      ]
    : [];

  const visibleRows: IStudentImportRowResult[] = useMemo(() => {
    if (!activeReport) return [];
    if (rowFilter === "ALL") return activeReport.rows;
    if (rowFilter === "VALID") return activeReport.rows.filter((r) => r.status === "VALID");
    return activeReport.rows.filter((r) => r.status !== "VALID");
  }, [activeReport, rowFilter]);

  return {
    isLoadingCareers: isLoadingCareers && !careersData,
    careersError,
    careerId,
    setCareerId: handleCareerChange,
    careerOptions: careers.map((c) => ({ value: c.id, label: c.name })),
    defaultCohortYear,
    setDefaultCohortYear: handleCohortChange,
    passwordMode,
    setPasswordMode: (mode: ImportPasswordMode) => {
      setPasswordMode(mode);
      setPasswordError(null);
    },
    initialPassword,
    setInitialPassword: (val: string) => {
      setInitialPassword(val);
      setPasswordError(null);
    },
    passwordError,
    fileName,
    rowCount: parsedRows.length,
    parseError,
    isValidating,
    isImporting,
    preview,
    finalResult,
    usedCommonPassword,
    summaryItems,
    filterGroups,
    visibleRows,
    validCount: preview?.summary.valid ?? 0,
    handleFileSelected: (file: File) => void handleFileSelected(file),
    clearFile,
    downloadTemplate: downloadStudentsCsvTemplate,
    requestImport,
    goToStudents: () => navigate(ROUTES.director.students),
    notifyCopied: () => notify("Contraseña copiada al portapapeles", "info", 2500),
    confirmModal: confirm.modalProps,
  };
}
