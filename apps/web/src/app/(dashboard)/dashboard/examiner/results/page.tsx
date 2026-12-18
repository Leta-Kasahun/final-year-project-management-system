import { USER_ROLES } from "@/constants/roles";
import { ResultWorkspaceAccess } from "@/features/grade-calculation-result-publication";

export default function ExaminerResultsPage() {
  return <ResultWorkspaceAccess role={USER_ROLES.EXAMINER_COMMITTEE} />;
}
