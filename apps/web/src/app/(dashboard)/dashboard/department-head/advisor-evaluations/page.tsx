import { Suspense } from 'react';
import { DashboardSkeleton } from '@/shared/components';
import { DepartmentHeadEvaluationWorkspace } from '@/features/grade-calculation-result-publication/components/DepartmentHeadEvaluationWorkspace';

export default function DepartmentHeadAdvisorEvaluationsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DepartmentHeadEvaluationWorkspace />
    </Suspense>
  );
}
