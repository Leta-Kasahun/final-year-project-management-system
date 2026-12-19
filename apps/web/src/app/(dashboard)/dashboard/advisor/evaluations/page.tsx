import { Suspense } from 'react';
import { DashboardSkeleton } from '@/shared/components';
import { AdvisorEvaluationWorkspace } from '@/features/grade-calculation-result-publication/components/AdvisorEvaluationWorkspace';

export default function AdvisorEvaluationsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AdvisorEvaluationWorkspace />
    </Suspense>
  );
}
