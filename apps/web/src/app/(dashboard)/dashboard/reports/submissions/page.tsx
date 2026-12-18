import {
  ReportingAccessGuard,
  SubmissionApprovalReport,
} from "@/features/reporting";
import { USER_ROLES } from "@/constants";

export default function SubmissionReportsPage() {
  return (
    <ReportingAccessGuard
      roles={[
        USER_ROLES.SUPER_ADMIN,
        USER_ROLES.DEPARTMENT_HEAD,
        USER_ROLES.EXAMINER_COMMITTEE,
        USER_ROLES.PROPOSAL_COMMITTEE,
      ]}
    >
      <SubmissionApprovalReport />
    </ReportingAccessGuard>
  );
}
