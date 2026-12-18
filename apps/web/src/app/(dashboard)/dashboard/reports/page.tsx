import {
  DepartmentOverviewReport,
  ReportingAccessGuard,
} from "@/features/reporting";
import { USER_ROLES } from "@/constants";

export default function DepartmentReportsPage() {
  return (
    <ReportingAccessGuard
      roles={[USER_ROLES.SUPER_ADMIN, USER_ROLES.DEPARTMENT_HEAD]}
    >
      <DepartmentOverviewReport />
    </ReportingAccessGuard>
  );
}
