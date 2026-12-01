import type { StudentImportRowDto } from "../interfaces/user.interface";

export const MAX_IMPORT_ROWS = 500;

export interface ParsedCsvResult {
  rows: StudentImportRowDto[];
  error: string | null;
}

function normalizeHeader(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\s-]+/g, "_");
}

function detectDelimiter(headerLine: string): "," | ";" {
  const semicolons = (headerLine.match(/;/g) ?? []).length;
  const commas = (headerLine.match(/,/g) ?? []).length;
  return semicolons >= commas ? ";" : ",";
}

/** RFC 4180 single-line parser supporting quoted fields and escaped quotes. */
function splitCsvLine(line: string, delimiter: "," | ";"): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      fields.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

const COLUMN_ALIASES: Record<
  "dni" | "firstName" | "lastName" | "email" | "cohortYear",
  string[]
> = {
  dni: ["dni", "documento", "nro_documento", "numero_documento"],
  firstName: ["nombre", "nombres", "firstname", "first_name"],
  lastName: ["apellido", "apellidos", "lastname", "last_name"],
  email: ["email", "correo", "mail", "correo_electronico"],
  cohortYear: ["cohorte", "cohort", "cohortyear", "cohort_year", "anio_ingreso", "ano_ingreso", "anio", "ano"],
};

function findColumnIndex(headers: string[], aliases: string[]): number {
  return headers.findIndex((h) => aliases.includes(h));
}

/** Parses a UTF-8 CSV file (comma or semicolon delimited) into student import rows. */
export function parseStudentsCsv(rawText: string): ParsedCsvResult {
  const cleaned = rawText.replace(/^\uFEFF/, "");
  const rawLines = cleaned.split(/\r?\n/);

  const firstNonEmptyIdx = rawLines.findIndex((l) => l.trim().length > 0);
  if (firstNonEmptyIdx === -1) {
    return { rows: [], error: "El archivo CSV está vacío." };
  }

  const headerLine = rawLines[firstNonEmptyIdx];
  const delimiter = detectDelimiter(headerLine);
  const headers = splitCsvLine(headerLine, delimiter).map(normalizeHeader);

  const dniIdx = findColumnIndex(headers, COLUMN_ALIASES.dni);
  const firstNameIdx = findColumnIndex(headers, COLUMN_ALIASES.firstName);
  const lastNameIdx = findColumnIndex(headers, COLUMN_ALIASES.lastName);
  const emailIdx = findColumnIndex(headers, COLUMN_ALIASES.email);
  const cohortIdx = findColumnIndex(headers, COLUMN_ALIASES.cohortYear);

  const missing: string[] = [];
  if (dniIdx === -1) missing.push("dni");
  if (firstNameIdx === -1) missing.push("nombre");
  if (lastNameIdx === -1) missing.push("apellido");
  if (emailIdx === -1) missing.push("email");

  if (missing.length > 0) {
    return {
      rows: [],
      error: `Faltan columnas obligatorias en el encabezado: ${missing.join(", ")}. Descargá la plantilla para ver el formato esperado.`,
    };
  }

  const rows: StudentImportRowDto[] = [];
  for (let i = firstNonEmptyIdx + 1; i < rawLines.length; i += 1) {
    const line = rawLines[i];
    if (!line.trim()) continue;

    const cols = splitCsvLine(line, delimiter);
    const rawCohort = cohortIdx !== -1 ? (cols[cohortIdx] ?? "").trim() : "";
    let cohortYear: number | null = null;
    if (rawCohort !== "") {
      // Non-numeric strings become -1 so the validator surfaces an explicit invalid-cohort error on that row.
      cohortYear = /^\d+$/.test(rawCohort) ? Number.parseInt(rawCohort, 10) : -1;
    }

    rows.push({
      rowNumber: i + 1,
      dni: (cols[dniIdx] ?? "").trim(),
      firstName: (cols[firstNameIdx] ?? "").trim(),
      lastName: (cols[lastNameIdx] ?? "").trim(),
      email: (cols[emailIdx] ?? "").trim(),
      cohortYear,
    });
  }

  if (rows.length === 0) {
    return {
      rows: [],
      error: "El archivo solo contiene encabezados y no tiene filas de alumnos.",
    };
  }

  if (rows.length > MAX_IMPORT_ROWS) {
    return {
      rows: [],
      error: `El archivo tiene ${rows.length} filas y el máximo por importación es ${MAX_IMPORT_ROWS}. Dividilo en lotes más pequeños.`,
    };
  }

  return { rows, error: null };
}

/** Downloads an Excel-friendly (UTF-8 BOM + semicolon) CSV template for students import. */
export function downloadStudentsCsvTemplate(): void {
  const currentYear = new Date().getFullYear();
  const lines = [
    "dni;nombre;apellido;email;cohorte",
    `42111222;Sofía;Morales;sofia.morales@instituto.edu.ar;${currentYear}`,
    `43222333;Tomás;Acuña;tomas.acuna@instituto.edu.ar;`,
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "plantilla-alumnos-classment.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
