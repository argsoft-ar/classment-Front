import { StaffDirectoryView } from "../../components/StaffDirectoryView/StaffDirectoryView";
import { useStaffManagement } from "../../hooks/useStaffManagement";
import { RoleLevel } from "../../types/rbac.types";

export function PreceptorsPage() {
  const staff = useStaffManagement({
    role: RoleLevel.PRECEPTOR,
    singularLabel: "preceptor/a",
  });

  return (
    <StaffDirectoryView
      breadcrumbLabel="Preceptores"
      title="Preceptores"
      subtitle="Gestión de cuentas de preceptoría con acceso a alumnos, inscripciones y consulta de actas"
      createLabel="Nuevo preceptor/a"
      nameColumnHeader="Preceptor/a"
      searchPlaceholder="Buscar por nombre, apellido, DNI o email..."
      searchAriaLabel="Buscar preceptores"
      tableCaption="Listado de preceptores"
      emptyMessage="Todavía no hay preceptores cargados."
      emptyFilteredMessage="Ningún preceptor coincide con los filtros actuales."
      staff={staff}
    />
  );
}
