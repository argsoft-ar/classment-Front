import { lazy, Suspense, type ComponentType } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { AuthGuard } from "./auth/authGuard";
import { Layout } from "./components/Layout/Layout";
import { LoadingState } from "./components/LoadingState/LoadingState";
import { useAuth } from "./hooks/useAuth";
import { ADMIN_ROLES, ALL_ROLES, RoleLevel, STAFF_ROLES } from "./types/rbac.types";
import { ROUTES, getHomePath } from "./config/navigation.config";

function lazyPage<K extends string>(
  loader: () => Promise<Record<K, ComponentType>>,
  exportName: K,
) {
  return lazy(async () => {
    const mod = await loader();
    return { default: mod[exportName] };
  });
}

const LoginPage = lazyPage(() => import("./pages/login/LoginPage"), "LoginPage");
const DirectorDashboardPage = lazyPage(
  () => import("./pages/director/DirectorDashboardPage"),
  "DirectorDashboardPage",
);
const CareersPage = lazyPage(() => import("./pages/director/CareersPage"), "CareersPage");
const CareerSubjectsPage = lazyPage(
  () => import("./pages/director/CareerSubjectsPage"),
  "CareerSubjectsPage",
);
const StudentsPage = lazyPage(() => import("./pages/director/StudentsPage"), "StudentsPage");
const StudentImportPage = lazyPage(
  () => import("./pages/director/StudentImportPage"),
  "StudentImportPage",
);
const StudentHistoryPage = lazyPage(
  () => import("./pages/director/StudentHistoryPage"),
  "StudentHistoryPage",
);
const TeachersPage = lazyPage(() => import("./pages/director/TeachersPage"), "TeachersPage");
const PreceptorsPage = lazyPage(
  () => import("./pages/director/PreceptorsPage"),
  "PreceptorsPage",
);
const DirectorsPage = lazyPage(() => import("./pages/director/DirectorsPage"), "DirectorsPage");
const PeriodsPage = lazyPage(() => import("./pages/director/PeriodsPage"), "PeriodsPage");
const InstitutionPage = lazyPage(
  () => import("./pages/director/InstitutionPage"),
  "InstitutionPage",
);
const StudentProgressPage = lazyPage(
  () => import("./pages/student/StudentProgressPage"),
  "StudentProgressPage",
);
const StudentEnrollmentPage = lazyPage(
  () => import("./pages/student/StudentEnrollmentPage"),
  "StudentEnrollmentPage",
);
const MyEnrollmentsPage = lazyPage(
  () => import("./pages/student/MyEnrollmentsPage"),
  "MyEnrollmentsPage",
);
const TeacherOfferingsPage = lazyPage(
  () => import("./pages/teacher/TeacherOfferingsPage"),
  "TeacherOfferingsPage",
);
const OfferingGradesPage = lazyPage(
  () => import("./pages/shared/OfferingGradesPage"),
  "OfferingGradesPage",
);
const AccountPage = lazyPage(() => import("./pages/shared/AccountPage"), "AccountPage");

function ProtectedShell({ allowedRoles }: { allowedRoles: RoleLevel[] }) {
  return (
    <AuthGuard allowedRoles={allowedRoles}>
      <Layout>
        <Suspense fallback={<LoadingState message="Cargando pantalla..." />}>
          <Outlet />
        </Suspense>
      </Layout>
    </AuthGuard>
  );
}

function FallbackRedirect() {
  const { user } = useAuth();
  return <Navigate to={getHomePath(user?.role)} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path={ROUTES.login}
          element={
            <Suspense fallback={<LoadingState message="Ingresando..." />}>
              <LoginPage />
            </Suspense>
          }
        />

          <Route element={<ProtectedShell allowedRoles={STAFF_ROLES} />}>
            <Route path={ROUTES.director.dashboard} element={<DirectorDashboardPage />} />
            <Route path={ROUTES.director.careers} element={<CareersPage />} />
            <Route path="/director/carreras/:careerId/materias" element={<CareerSubjectsPage />} />
            <Route path={ROUTES.director.students} element={<StudentsPage />} />
            <Route path={ROUTES.director.studentImport} element={<StudentImportPage />} />
            <Route path="/director/alumnos/:studentId/historial" element={<StudentHistoryPage />} />
            <Route path={ROUTES.director.periods} element={<PeriodsPage />} />
            <Route path="/director/ofertas/:offeringId" element={<OfferingGradesPage />} />
          </Route>

          <Route element={<ProtectedShell allowedRoles={ADMIN_ROLES} />}>
            <Route path={ROUTES.director.teachers} element={<TeachersPage />} />
            <Route path={ROUTES.director.preceptors} element={<PreceptorsPage />} />
          </Route>

          <Route element={<ProtectedShell allowedRoles={[RoleLevel.SUPER_ADMIN]} />}>
            <Route path={ROUTES.director.directors} element={<DirectorsPage />} />
            <Route path={ROUTES.director.institution} element={<InstitutionPage />} />
          </Route>

          <Route element={<ProtectedShell allowedRoles={ALL_ROLES} />}>
            <Route path={ROUTES.account} element={<AccountPage />} />
          </Route>

          <Route element={<ProtectedShell allowedRoles={[RoleLevel.ALUMNO]} />}>
            <Route path={ROUTES.student.progress} element={<StudentProgressPage />} />
            <Route path={ROUTES.student.enrollment} element={<StudentEnrollmentPage />} />
            <Route path={ROUTES.student.myEnrollments} element={<MyEnrollmentsPage />} />
          </Route>

          <Route element={<ProtectedShell allowedRoles={[RoleLevel.DOCENTE]} />}>
            <Route path={ROUTES.teacher.offerings} element={<TeacherOfferingsPage />} />
            <Route path="/docente/ofertas/:offeringId" element={<OfferingGradesPage />} />
          </Route>

          <Route path="*" element={<FallbackRedirect />} />
        </Routes>
    </BrowserRouter>
  );
}
