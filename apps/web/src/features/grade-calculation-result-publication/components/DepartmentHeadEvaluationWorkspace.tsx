'use client';

import React, { useState } from 'react';
import {
  useAdvisorEvaluationDetail,
  useAdvisorEvaluationHistory,
  useAdvisorEvaluations,
  useApproveAdvisorEvaluation,
  useReturnAdvisorEvaluation,
} from '../hooks/useAdvisorEvaluations';
import type { AdvisorEvaluationStatus } from '../types/advisor-evaluation.types';

export function DepartmentHeadEvaluationWorkspace() {
  const [statusFilter, setStatusFilter] = useState<AdvisorEvaluationStatus | ''>('');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState('');
  const [returnDialogOpen, setReturnDialogOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: listData, isLoading } = useAdvisorEvaluations(
    statusFilter ? { status: statusFilter } : undefined,
  );
  const { data: detail } = useAdvisorEvaluationDetail(selectedGroupId);
  const { data: historyData } = useAdvisorEvaluationHistory(selectedGroupId);

  const approveMutation = useApproveAdvisorEvaluation(selectedGroupId ?? '');
  const returnMutation = useReturnAdvisorEvaluation(selectedGroupId ?? '');

  const handleApprove = async () => {
    if (!detail) return;
    setFeedback(null);
    setErrorMsg(null);
    try {
      await approveMutation.mutateAsync(detail.version);
      setFeedback('Evaluation approved successfully.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Approval failed.');
    }
  };

  const handleReturn = async () => {
    if (!detail) return;
    if (!returnReason.trim()) {
      setErrorMsg('Return reason is required.');
      return;
    }
    setFeedback(null);
    setErrorMsg(null);
    try {
      await returnMutation.mutateAsync({
        expectedVersion: detail.version,
        reason: returnReason.trim(),
      });
      setReturnDialogOpen(false);
      setReturnReason('');
      setFeedback('Evaluation returned to Advisor for correction.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Return failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#E2E8F0] bg-white p-6">
        <div>
          <h1 className="text-xl font-semibold text-[#1E293B]">
            Department Head — Advisor Evaluation Review
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Review submitted advisor evaluations, approve exact versions, or return with a reason.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as AdvisorEvaluationStatus | '')}
          className="border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="DRAFT">DRAFT</option>
          <option value="SUBMITTED">SUBMITTED</option>
          <option value="RETURNED">RETURNED</option>
          <option value="APPROVED">APPROVED</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="border border-[#E2E8F0] bg-white p-4">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[#3A5578]">
            Evaluations
          </h2>
          {isLoading ? (
            <p className="text-sm text-[#64748B]">Loading...</p>
          ) : !listData?.items.length ? (
            <p className="text-sm text-[#64748B]">No evaluations found.</p>
          ) : (
            <ul className="space-y-2">
              {listData.items.map((item) => (
                <li key={item.groupId}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGroupId(item.groupId);
                      setFeedback(null);
                      setErrorMsg(null);
                    }}
                    className={`w-full border p-3 text-left text-sm ${
                      selectedGroupId === item.groupId
                        ? 'border-[#48B5E8] bg-[#F0F9FF]'
                        : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="font-medium text-[#1E293B]">{item.groupName}</div>
                    <div className="text-xs text-[#64748B]">
                      Advisor: {item.advisorName}
                    </div>
                    <div className="mt-1 flex justify-between text-xs">
                      <span>{item.academicCycleName}</span>
                      <span className="font-semibold text-[#3A5578]">{item.status}</span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-6 lg:col-span-2">
          {!detail ? (
            <div className="border border-[#E2E8F0] bg-white p-6 text-sm text-[#64748B]">
              Select an evaluation to review.
            </div>
          ) : (
            <div className="border border-[#E2E8F0] bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#1E293B]">{detail.groupName}</h2>
                  <p className="text-xs text-[#64748B]">
                    Advisor: {detail.advisorName} · v{detail.version} · Shared CP6:{' '}
                    {detail.cp6Mark ?? '—'}
                  </p>
                </div>
                <span className="border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#3A5578]">
                  {detail.status}
                </span>
              </div>

              {errorMsg && (
                <div className="border border-[#DC2626] bg-[#FEF2F2] p-3 text-sm text-[#DC2626]">
                  {errorMsg}
                </div>
              )}
              {feedback && (
                <div className="border border-[#48B5E8] bg-[#F0F9FF] p-3 text-sm text-[#1E293B]">
                  {feedback}
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-[#E2E8F0] text-sm">
                  <thead className="bg-[#F8FAFC] text-left text-xs uppercase text-[#3A5578]">
                    <tr>
                      <th className="border border-[#E2E8F0] p-2">Student</th>
                      <th className="border border-[#E2E8F0] p-2">CP1</th>
                      <th className="border border-[#E2E8F0] p-2">CP2</th>
                      <th className="border border-[#E2E8F0] p-2">CP3</th>
                      <th className="border border-[#E2E8F0] p-2">CP4</th>
                      <th className="border border-[#E2E8F0] p-2">CP5</th>
                      <th className="border border-[#E2E8F0] p-2">CP6</th>
                      <th className="border border-[#E2E8F0] p-2">Individual</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.students.map((s) => (
                      <tr key={s.studentId}>
                        <td className="border border-[#E2E8F0] p-2 font-medium">
                          {s.studentName}
                        </td>
                        <td className="border border-[#E2E8F0] p-2">{s.cp1Mark ?? '—'}</td>
                        <td className="border border-[#E2E8F0] p-2">{s.cp2Mark ?? '—'}</td>
                        <td className="border border-[#E2E8F0] p-2">{s.cp3Mark ?? '—'}</td>
                        <td className="border border-[#E2E8F0] p-2">{s.cp4Mark ?? '—'}</td>
                        <td className="border border-[#E2E8F0] p-2">{s.cp5Mark ?? '—'}</td>
                        <td className="border border-[#E2E8F0] p-2">{detail.cp6Mark ?? '—'}</td>
                        <td className="border border-[#E2E8F0] p-2 font-semibold">
                          {s.advisorEvaluationMark ?? '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {detail.canApprove && (
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setReturnDialogOpen(true)}
                    className="border border-[#DC2626] bg-white px-4 py-2 text-sm font-medium text-[#DC2626]"
                  >
                    Return for Correction
                  </button>
                  <button
                    type="button"
                    onClick={handleApprove}
                    disabled={approveMutation.isPending}
                    className="bg-[#48B5E8] px-4 py-2 text-sm font-medium text-white hover:bg-[#279FD8]"
                  >
                    {approveMutation.isPending ? 'Approving...' : 'Approve Evaluation'}
                  </button>
                </div>
              )}

              {historyData && historyData.items.length > 0 && (
                <div className="border-t border-[#E2E8F0] pt-4">
                  <h3 className="mb-2 text-xs font-semibold uppercase text-[#3A5578]">
                    History
                  </h3>
                  <ul className="space-y-1 text-xs text-[#64748B]">
                    {historyData.items.map((h) => (
                      <li key={h.id}>
                        <strong>{h.action}</strong> (v{h.version}) by {h.actorName}
                        {h.reason ? ` — ${h.reason}` : ''} ·{' '}
                        {new Date(h.createdAt).toLocaleString()}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {returnDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md border border-[#E2E8F0] bg-white p-6">
            <h3 className="text-lg font-semibold text-[#1E293B]">
              Return Evaluation for Correction
            </h3>
            <textarea
              rows={4}
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              placeholder="Enter required reason for returning..."
              className="mt-3 w-full border border-[#E2E8F0] p-2 text-sm"
            />
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReturnDialogOpen(false)}
                className="border border-[#E2E8F0] px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReturn}
                disabled={returnMutation.isPending}
                className="bg-[#DC2626] px-4 py-2 text-sm font-medium text-white"
              >
                {returnMutation.isPending ? 'Returning...' : 'Confirm Return'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
