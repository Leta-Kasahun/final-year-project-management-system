"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Breadcrumbs,
  EmptyState,
  ErrorAlert,
  LoadingButton,
  PageHeader,
  TableSkeleton,
  SideDrawer,
} from "@/shared/components";
import { getFriendlyErrorMessage, notify } from "@/shared/utils";
import { formatDateTime } from "@/shared/utils/date.util";
import {
  useAdvisorDisputes,
  useAppealDetail,
  useInvalidateAppeals,
} from "../hooks/useAppeals";
import { appealService } from "../services/appeal.service";
import { AppealDocumentsSection } from "./AppealDocumentsSection";
import { AppealStatusBadge } from "./AppealStatusBadge";

export function AdvisorAppealsWorkspace() {
  const query = useAdvisorDisputes({ page: 1, limit: 20 });
  const invalidate = useInvalidateAppeals();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [clarification, setClarification] = useState("");
  const [busy, setBusy] = useState(false);

  const detailQuery = useAppealDetail(selectedId);
  const items = query.data?.items ?? [];
  const detail = detailQuery.data;

  const advisorComponent = detail?.components.find(
    (c) => c.componentType === "ADVISOR_EVALUATION",
  );

  const handleSubmit = async () => {
    if (!detail || clarification.trim().length < 15) {
      notify.error("Provide a clear clarification (minimum 15 characters).");
      return;
    }
    setBusy(true);
    try {
      await appealService.submitAdvisorClarification(detail.id, clarification.trim());
      setClarification("");
      await invalidate();
      notify.success("Advisor clarification submitted.");
    } catch (err) {
      notify.error(getFriendlyErrorMessage(err, "Unable to submit clarification."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-w-0 space-y-5">
      <Breadcrumbs items={[{ label: "Evaluation Appeals" }]} />
      <PageHeader
        title="Advisor Evaluation Disputes"
        description="Provide factual clarification and evidence for Advisor Evaluation appeals. Original advisors cannot independently approve corrections to their own evaluations."
      />

      {query.isPending ? (
        <TableSkeleton />
      ) : query.isError ? (
        <ErrorAlert
          title="Unable to load advisor disputes"
          error={getFriendlyErrorMessage(query.error)}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No advisor evaluation disputes"
          description="Appeals disputing Advisor Evaluation criteria for your supervised groups will appear here."
        />
      ) : (
        <div className="overflow-x-auto border border-border-default bg-bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border-default bg-bg-main text-xs font-semibold uppercase text-text-secondary">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Group</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-default">
              {items.map((appeal) => (
                <tr key={appeal.id} className="hover:bg-bg-hover/60">
                  <td className="px-4 py-3 font-medium text-text-primary">
                    {appeal.referenceCode ?? "—"}
                  </td>
                  <td className="px-4 py-3">{appeal.studentName}</td>
                  <td className="px-4 py-3 text-xs text-text-secondary">
                    {appeal.groupName ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <AppealStatusBadge status={appeal.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-text-secondary">
                    {formatDateTime(appeal.submittedAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="rounded-none"
                      onClick={() => setSelectedId(appeal.id)}
                    >
                      View & Clarify
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <SideDrawer
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title={detail?.referenceCode ?? "Advisor Clarification"}
        subtitle="Provide clarification only (conflict-of-interest safeguard active)"
      >
        {detailQuery.isPending ? (
          <TableSkeleton />
        ) : !detail || !advisorComponent ? (
          <ErrorAlert title="Not found" error="Unable to load advisor evaluation dispute." />
        ) : (
          <div className="space-y-4">
            <div className="border border-border-default bg-bg-main p-3 text-sm">
              <p className="font-semibold text-text-primary">
                Disputed CP1–CP6 Criteria:{" "}
                {advisorComponent.advisorCriteria.join(", ") || "—"}
              </p>
              <p className="mt-1 text-text-body">{advisorComponent.explanation}</p>
            </div>

            {advisorComponent.advisorClarification && (
              <div className="border border-accent/40 bg-bg-active p-3 text-sm">
                <p className="text-xs font-semibold text-accent">
                  Your Submitted Clarification
                </p>
                <p className="mt-1 text-text-primary">
                  {advisorComponent.advisorClarification}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-text-primary">
                Supporting Documents
              </h3>
              <AppealDocumentsSection appealId={detail.id} documents={detail.documents} />
            </div>

            <div className="space-y-2 border-t border-border-default pt-3">
              <label className="block text-sm font-semibold text-text-primary">
                Submit / Update Clarification
              </label>
              <textarea
                rows={4}
                value={clarification}
                onChange={(e) => setClarification(e.target.value)}
                placeholder="Provide factual clarification referencing supervision logs and CP1–CP6 rubric evidence..."
                className="w-full border border-border-default bg-bg-surface px-3 py-2 text-sm rounded-none"
              />
              <LoadingButton
                isLoading={busy}
                loadingText="Submitting..."
                className="rounded-none bg-accent text-white"
                onClick={() => void handleSubmit()}
              >
                Submit Clarification
              </LoadingButton>
            </div>
          </div>
        )}
      </SideDrawer>
    </div>
  );
}
