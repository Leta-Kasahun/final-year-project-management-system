import {
  GroupProgressReport,
  ReportingAccessGuard,
} from "@/features/reporting";
import { USER_ROLES } from "@/constants";

export default function GroupProgressPage() {
  return (
    <ReportingAccessGuard
      roles={[
        USER_ROLES.SUPER_ADMIN,
        USER_ROLES.DEPARTMENT_HEAD,
        USER_ROLES.ADVISOR,
      ]}
    >
      <GroupProgressReport />
    </ReportingAccessGuard>
  );
}
