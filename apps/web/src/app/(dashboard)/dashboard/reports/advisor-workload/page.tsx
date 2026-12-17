import {
  AdvisorWorkloadReport,
  ReportingAccessGuard,
} from "@/features/reporting";
import { USER_ROLES } from "@/constants";

export default function AdvisorWorkloadPage() {
  return (
    <ReportingAccessGuard
      roles={[
        USER_ROLES.SUPER_ADMIN,
        USER_ROLES.DEPARTMENT_HEAD,
        USER_ROLES.ADVISOR,
      ]}
    >
      <AdvisorWorkloadReport />
    </ReportingAccessGuard>
  );
}
