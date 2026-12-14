"use client";

import { useState } from "react";
import { LoadingButton } from "@/shared/components";
import { getFriendlyErrorMessage } from "@/shared/utils";
import { useCreateFeedback } from "../hooks";
import type { AdvisorFeedbackType, SupervisionGroupMember } from "../types";

interface FeedbackComposerProps {
  groupId: string;
  members: SupervisionGroupMember[];
}

export function FeedbackComposer({ groupId, members }: FeedbackComposerProps) {
  const [studentId, setStudentId] = useState("");
  const [type, setType] = useState<AdvisorFeedbackType>("OBSERVATION");
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const createFeedback = useCreateFeedback();

  const handleSave = async () => {
    setError(null);
    if (!content.trim()) {
      setError("Feedback content is required.");
      return;
    }
    try {
      await createFeedback.mutateAsync({
        groupId,
        ...(studentId ? { studentId } : {}),
        content: content.trim(),
        type,
      });
      setContent("");
      setStudentId("");
      setType("OBSERVATION");
    } catch (feedbackError) {
      setError(getFriendlyErrorMessage(feedbackError));
    }
  };

  return (
    <div className="space-y-2 border border-[#E2E8F0] bg-[#F8FAFC] p-3">
      <p className="text-sm font-semibold text-[#0F172A]">Add Supervision Note</p>
      {error ? (
        <p className="border border-[#FECACA] bg-[#FEF2F2] p-2 text-xs text-[#DC2626]">
          {error}
        </p>
      ) : null}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="space-y-1 text-xs font-medium text-[#334155]">
          <span>Student (optional)</span>
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="h-9 w-full rounded-none border border-[#E2E8F0] bg-white px-2 text-sm text-[#0F172A]"
          >
            <option value="">Whole group</option>
            {members.map((member) => (
              <option key={member.studentId} value={member.studentId}>
                {member.firstName} {member.lastName}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-xs font-medium text-[#334155]">
          <span>Type</span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as AdvisorFeedbackType)}
            className="h-9 w-full rounded-none border border-[#E2E8F0] bg-white px-2 text-sm text-[#0F172A]"
          >
            <option value="OBSERVATION">Observation</option>
            <option value="FOLLOW_UP">Follow Up</option>
            <option value="RECOMMENDATION">Recommendation</option>
          </select>
        </label>
      </div>
      <textarea
        rows={2}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Note for the group or a specific student"
        className="w-full rounded-none border border-[#E2E8F0] bg-white px-2 py-1.5 text-sm text-[#0F172A]"
      />
      <div className="flex justify-end">
        <LoadingButton
          type="button"
          isLoading={createFeedback.isPending}
          onClick={handleSave}
          className="h-8 rounded-none bg-[#3A5578] px-3 text-xs font-medium text-white hover:bg-[#2D4565]"
        >
          Add Note
        </LoadingButton>
      </div>
    </div>
  );
}
