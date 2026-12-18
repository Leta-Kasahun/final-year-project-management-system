'use client';

import React, { useState } from 'react';
import {
  useAdvisorEvaluationDetail,
  useAdvisorEvaluationHistory,
  useAdvisorEvaluations,
  useSaveAdvisorEvaluationDraft,
  useSubmitAdvisorEvaluation,
} from '../hooks/useAdvisorEvaluations';
import type { AdvisorEvaluationDetailDto } from '../types/advisor-evaluation.types';

function computePreviewTotal(
  cp1: string,
  cp2: string,
  cp3: string,
  cp4: string,
  cp5: string,
  cp6: string,
): string {
  const nums = [cp1, cp2, cp3, cp4, cp5, cp6].map((v) =>
    v.trim() === '' ? NaN : Number(v),
  );
  if (nums.some((n) => !Number.isFinite(n))) {
    return '—';
  }
  const cents = nums.reduce((acc, n) => acc + Math.round(n * 100), 0);
  return (cents / 100).toFixed(2);
}

function parseNullableScore(val: string): number | null {
  const trimmed = val.trim();
  if (trimmed === '') return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export function AdvisorEvaluationWorkspace() {
  const { data: listData, isLoading: isListLoading } = useAdvisorEvaluations();
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const effectiveGroupId = selectedGroupId ?? listData?.items[0]?.groupId ?? null;

  const { data: detail, isLoading: isDetailLoading } =
    useAdvisorEvaluationDetail(effectiveGroupId);
  const { data: historyData } = useAdvisorEvaluationHistory(effectiveGroupId);

  const saveMutation = useSaveAdvisorEvaluationDraft(effectiveGroupId ?? '');
  const submitMutation = useSubmitAdvisorEvaluation(effectiveGroupId ?? '');

  const [cp6Override, setCp6Override] = useState<string | null>(null);
  const [studentOverrides, setStudentOverrides] = useState<
    Record<
      string,
      { cp1: string; cp2: string; cp3: string; cp4: string; cp5: string }
    >
  >({});

  const cp6Input =
    cp6Override ?? (detail?.cp6Mark !== null && detail?.cp6Mark !== undefined ? String(detail.cp6Mark) : '');

  const studentInputs: Record<
    string,
    { cp1: string; cp2: string; cp3: string; cp4: string; cp5: string }
  > = {};
  if (detail) {
    for (const s of detail.students) {
      studentInputs[s.studentId] = studentOverrides[s.studentId] ?? {
        cp1: s.cp1Mark !== null ? String(s.cp1Mark) : '',
        cp2: s.cp2Mark !== null ? String(s.cp2Mark) : '',
        cp3: s.cp3Mark !== null ? String(s.cp3Mark) : '',
        cp4: s.cp4Mark !== null ? String(s.cp4Mark) : '',
        cp5: s.cp5Mark !== null ? String(s.cp5Mark) : '',
      };
    }
  }

  const handleSaveDraft = async () => {
    if (!detail || !selectedGroupId) return;
    setErrorMessage(null);
    setFeedbackMessage(null);
    try {
      await saveMutation.mutateAsync({
        expectedVersion: detail.version,
        cp6Mark: parseNullableScore(cp6Input),
        students: detail.students.map((s) => {
          const row = studentInputs[s.studentId];
          return {
            studentId: s.studentId,
            cp1Mark: parseNullableScore(row?.cp1 ?? ''),
            cp2Mark: parseNullableScore(row?.cp2 ?? ''),
            cp3Mark: parseNullableScore(row?.cp3 ?? ''),
            cp4Mark: parseNullableScore(row?.cp4 ?? ''),
            cp5Mark: parseNullableScore(row?.cp5 ?? ''),
          };
        }),
      });
      setFeedbackMessage('Draft saved successfully.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to save draft evaluation.',
      );
    }
  };

  const handleConfirmSubmit = async () => {
    if (!detail || !selectedGroupId) return;
    setErrorMessage(null);
    setFeedbackMessage(null);
    try {
      await submitMutation.mutateAsync(detail.version);
      setConfirmSubmitOpen(false);
      setFeedbackMessage('Evaluation submitted for Department Head review.');
    } catch (err) {
      setConfirmSubmitOpen(false);
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to submit evaluation.',
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="border border-[#E2E8F0] bg-white p-6">
        <h1 className="text-xl font-semibold text-[#1E293B]">
          Advisor Final Evaluations
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Enter CP1–CP5 individual marks and one shared CP6 team mark (up to 2 decimal places).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <div className="border border-[#E2E8F0] bg-white p-4">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[#3A5578]">
            Assigned Groups
          </h2>
          {isListLoading ? (
            <p className="text-sm text-[#64748B]">Loading groups...</p>
          ) : !listData?.items.length ? (
            <p className="text-sm text-[#64748B]">No assigned groups found.</p>
          ) : (
            <ul className="space-y-2">
              {listData.items.map((item) => (
                <li key={item.groupId}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGroupId(item.groupId);
                      setFeedbackMessage(null);
                      setErrorMessage(null);
                    }}
                    className={`w-full border p-3 text-left text-sm transition-colors ${
                      selectedGroupId === item.groupId
                        ? 'border-[#48B5E8] bg-[#F0F9FF]'
                        : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="font-medium text-[#1E293B]">{item.groupName}</div>
                    <div className="mt-1 flex items-center justify-between text-xs text-[#64748B]">
                      <span>{item.academicCycleName}</span>
                      <span className="font-semibold">{item.status}</span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-6 lg:col-span-3">
          {isDetailLoading ? (
            <div className="border border-[#E2E8F0] bg-white p-6 text-sm text-[#64748B]">
              Loading evaluation...
            </div>
          ) : !detail ? (
            <div className="border border-[#E2E8F0] bg-white p-6 text-sm text-[#64748B]">
              Select an assigned group to begin.
            </div>
          ) : (
            <EvaluationDetailPanel
              detail={detail}
              cp6Input={cp6Input}
              setCp6Input={setCp6Override}
              studentInputs={studentInputs}
              setStudentInputs={setStudentOverrides}
              onSaveDraft={handleSaveDraft}
              onOpenSubmit={() => setConfirmSubmitOpen(true)}
              isSaving={saveMutation.isPending}
              isSubmitting={submitMutation.isPending}
              feedbackMessage={feedbackMessage}
              errorMessage={errorMessage}
            />
          )}

          {historyData && historyData.items.length > 0 && (
            <div className="border border-[#E2E8F0] bg-white p-6">
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[#3A5578]">
                Evaluation History
              </h3>
              <ul className="space-y-2 text-sm">
                {historyData.items.map((h) => (
                  <li
                    key={h.id}
                    className="flex flex-wrap items-center justify-between border-b border-[#E2E8F0] pb-2"
                  >
                    <span>
                      <strong>{h.action}</strong> (v{h.version}) by {h.actorName}
                      {h.reason ? ` — Reason: ${h.reason}` : ''}
                    </span>
                    <span className="text-xs text-[#64748B]">
                      {new Date(h.createdAt).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {confirmSubmitOpen && detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md border border-[#E2E8F0] bg-white p-6">
            <h3 className="text-lg font-semibold text-[#1E293B]">
              Confirm Evaluation Submission
            </h3>
            <p className="mt-2 text-sm text-[#64748B]">
              Submitting freezes the active student roster and locks this evaluation for
              Department Head review.
            </p>
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="border border-[#E2E8F0] px-4 py-2 text-sm text-[#1E293B]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSubmit}
                disabled={submitMutation.isPending}
                className="bg-[#48B5E8] px-4 py-2 text-sm font-medium text-white hover:bg-[#279FD8]"
              >
                {submitMutation.isPending ? 'Submitting...' : 'Confirm Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EvaluationDetailPanel(props: {
  detail: AdvisorEvaluationDetailDto;
  cp6Input: string;
  setCp6Input: (v: string) => void;
  studentInputs: Record<
    string,
    { cp1: string; cp2: string; cp3: string; cp4: string; cp5: string }
  >;
  setStudentInputs: React.Dispatch<
    React.SetStateAction<
      Record<string, { cp1: string; cp2: string; cp3: string; cp4: string; cp5: string }>
    >
  >;
  onSaveDraft: () => void;
  onOpenSubmit: () => void;
  isSaving: boolean;
  isSubmitting: boolean;
  feedbackMessage: string | null;
  errorMessage: string | null;
}) {
  const { detail } = props;
  const readOnly = !detail.canEdit;

  return (
    <div className="border border-[#E2E8F0] bg-white p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div>
          <h2 className="text-lg font-semibold text-[#1E293B]">{detail.groupName}</h2>
          <p className="text-xs text-[#64748B]">
            Cycle: {detail.academicCycleName} · Version: v{detail.version}
          </p>
        </div>
        <span className="border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-xs font-semibold text-[#3A5578]">
          {detail.status}
        </span>
      </div>

      {detail.status === 'RETURNED' && detail.returnReason && (
        <div className="border border-[#DC2626] bg-[#FEF2F2] p-3 text-sm text-[#DC2626]">
          <strong>Returned for Correction:</strong> {detail.returnReason}
        </div>
      )}

      {props.errorMessage && (
        <div className="border border-[#DC2626] bg-[#FEF2F2] p-3 text-sm text-[#DC2626]">
          {props.errorMessage}
        </div>
      )}

      {props.feedbackMessage && (
        <div className="border border-[#48B5E8] bg-[#F0F9FF] p-3 text-sm text-[#1E293B]">
          {props.feedbackMessage}
        </div>
      )}

      <div className="border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <label className="block text-sm font-medium text-[#1E293B]">
          CP6 — Overall Performance of the Team (Shared Group Score, Max 3)
        </label>
        <input
          type="number"
          step="0.01"
          min="0"
          max="3"
          disabled={readOnly}
          value={props.cp6Input}
          onChange={(e) => props.setCp6Input(e.target.value)}
          className="mt-2 w-40 border border-[#E2E8F0] bg-white px-3 py-2 text-sm disabled:bg-[#F2F2F2]"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-[#E2E8F0] text-sm">
          <thead className="bg-[#F8FAFC] text-left text-xs uppercase text-[#3A5578]">
            <tr>
              <th className="border border-[#E2E8F0] p-2">Student</th>
              <th className="border border-[#E2E8F0] p-2">CP1 (3)</th>
              <th className="border border-[#E2E8F0] p-2">CP2 (3)</th>
              <th className="border border-[#E2E8F0] p-2">CP3 (4)</th>
              <th className="border border-[#E2E8F0] p-2">CP4 (4)</th>
              <th className="border border-[#E2E8F0] p-2">CP5 (3)</th>
              <th className="border border-[#E2E8F0] p-2">Total (20)</th>
            </tr>
          </thead>
          <tbody>
            {detail.students.map((s) => {
              const row = props.studentInputs[s.studentId] ?? {
                cp1: '',
                cp2: '',
                cp3: '',
                cp4: '',
                cp5: '',
              };
              const previewTotal = computePreviewTotal(
                row.cp1,
                row.cp2,
                row.cp3,
                row.cp4,
                row.cp5,
                props.cp6Input,
              );
              const updateField = (
                field: 'cp1' | 'cp2' | 'cp3' | 'cp4' | 'cp5',
                val: string,
              ) => {
                props.setStudentInputs((prev) => ({
                  ...prev,
                  [s.studentId]: { ...row, [field]: val },
                }));
              };
              return (
                <tr key={s.studentId}>
                  <td className="border border-[#E2E8F0] p-2 font-medium">
                    {s.studentName}
                  </td>
                  {(['cp1', 'cp2', 'cp3', 'cp4', 'cp5'] as const).map((field) => (
                    <td key={field} className="border border-[#E2E8F0] p-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max={field === 'cp3' || field === 'cp4' ? '4' : '3'}
                        disabled={readOnly}
                        value={row[field]}
                        onChange={(e) => updateField(field, e.target.value)}
                        className="w-20 border border-[#E2E8F0] px-2 py-1 text-sm disabled:bg-[#F2F2F2]"
                      />
                    </td>
                  ))}
                  <td className="border border-[#E2E8F0] p-2 font-semibold">
                    {previewTotal}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {!readOnly && (
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={props.onSaveDraft}
            disabled={props.isSaving}
            className="border border-[#48B5E8] bg-white px-4 py-2 text-sm font-medium text-[#279FD8] hover:bg-[#F0F9FF]"
          >
            {props.isSaving ? 'Saving...' : 'Save Draft'}
          </button>
          <button
            type="button"
            onClick={props.onOpenSubmit}
            disabled={props.isSubmitting}
            className="bg-[#48B5E8] px-4 py-2 text-sm font-medium text-white hover:bg-[#279FD8]"
          >
            Submit Evaluation
          </button>
        </div>
      )}
    </div>
  );
}
