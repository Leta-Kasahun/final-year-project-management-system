import { USER_ROLES } from "@/constants/roles";
import { ResultWorkspaceAccess } from "@/features/grade-calculation-result-publication";

export default function DepartmentHeadResultsPage() {
  return <ResultWorkspaceAccess role={USER_ROLES.DEPARTMENT_HEAD} />;
}
