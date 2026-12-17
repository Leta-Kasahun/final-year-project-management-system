import {
  ReportingAccessGuard,
  StudentPerformanceReport,
} from "@/features/reporting";
import { USER_ROLES } from "@/constants";

export default function StudentPerformancePage() {
  return (
    <ReportingAccessGuard
      roles={[
        USER_ROLES.SUPER_ADMIN,
        USER_ROLES.DEPARTMENT_HEAD,
        USER_ROLES.ADVISOR,
        USER_ROLES.STUDENT,
      ]}
    >
      <StudentPerformanceReport />
    </ReportingAccessGuard>
  );
}
