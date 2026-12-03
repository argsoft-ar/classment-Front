import { useId, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Download, FileSpreadsheet, Upload, X } from "lucide-react";
import { Button } from "../Button/Button";
import styles from "./CsvDropzone.module.css";

export interface CsvDropzoneProps {
  fileName: string | null;
  rowCount: number;
  disabled?: boolean;
  onFileSelected: (file: File) => void;
  onClear: () => void;
  onDownloadTemplate: () => void;
}

export function CsvDropzone({
  fileName,
  rowCount,
  disabled = false,
  onFileSelected,
  onClear,
  onDownloadTemplate,
}: CsvDropzoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) onFileSelected(file);
  };

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
    // Reset so selecting the same file again after editing triggers onChange.
    e.target.value = "";
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const onDragLeave = () => setIsDragging(false);

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (!disabled) handleFiles(e.dataTransfer.files);
  };

  return (
    <div className={styles.wrapper}>
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className={styles.hiddenInput}
        onChange={onChange}
        disabled={disabled}
      />

      {fileName ? (
        <div className={styles.fileCard}>
          <div className={styles.fileInfo}>
            <FileSpreadsheet className={styles.fileIcon} size={22} aria-hidden="true" />
            <div className={styles.fileText}>
              <span className={styles.fileName}>{fileName}</span>
              <span className={styles.fileMeta}>
                {rowCount} {rowCount === 1 ? "fila detectada" : "filas detectadas"}
              </span>
            </div>
          </div>
          <div className={styles.fileActions}>
            <Button
              label="Cambiar archivo"
              size="sm"
              variant="secondary"
              icon={Upload}
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
            />
            <Button
              label="Quitar"
              size="sm"
              variant="secondary"
              icon={X}
              disabled={disabled}
              onClick={onClear}
            />
          </div>
        </div>
      ) : (
        <div
          className={`${styles.dropzone} ${isDragging ? styles.dropzoneActive : ""}`.trim()}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
        >
          <Upload className={styles.uploadIcon} size={26} aria-hidden="true" />
          <div className={styles.dropText}>
            <p className={styles.dropTitle}>Arrastrá tu archivo CSV acá o seleccionalo desde tu equipo</p>
            <p className={styles.dropHint}>
              Columnas obligatorias: <strong>dni, nombre, apellido, email</strong> (opcional:{" "}
              <strong>año de ingreso / cohorte</strong>). En Excel, guardá usando «CSV UTF-8 (delimitado por comas)».
            </p>
          </div>
          <div className={styles.dropActions}>
            <Button
              label="Seleccionar archivo CSV"
              icon={Upload}
              size="sm"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
            />
            <Button
              label="Descargar plantilla CSV"
              icon={Download}
              size="sm"
              variant="secondary"
              disabled={disabled}
              onClick={onDownloadTemplate}
            />
          </div>
        </div>
      )}
    </div>
  );
}
