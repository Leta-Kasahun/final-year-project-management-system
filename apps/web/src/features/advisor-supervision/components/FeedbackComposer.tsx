"use client";

import { useState } from "react";
import {
  ErrorAlert,
  FilterSelect,
  FormField,
  LoadingButton,
} from "@/shared/components";
import { getFriendlyErrorMessage } from "@/shared/utils";
import { useCreateFeedback } from "../hooks";
import type { AdvisorFeedbackType, SupervisionGroupMember } from "../types";

interface FeedbackComposerProps {
  groupId: string;
  members: SupervisionGroupMember[];
}

const FEEDBACK_TYPE_OPTIONS: { value: AdvisorFeedbackType; label: string }[] = [
  { value: "OBSERVATION", label: "Observation" },
  { value: "FOLLOW_UP", label: "Follow Up" },
  { value: "RECOMMENDATION", label: "Recommendation" },
];

export function FeedbackComposer({ groupId, members }: FeedbackComposerProps) {
  const [studentId, setStudentId] = useState("");
  const [type, setType] = useState<AdvisorFeedbackType>("OBSERVATION");
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const createFeedback = useCreateFeedback();

  const studentOptions = [
    { value: "", label: "Whole group" },
    ...members.map((member) => ({
      value: member.studentId,
      label: `${member.firstName} ${member.lastName}`,
    })),
  ];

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
    <div className="space-y-3 border border-border-default bg-bg-main/60 p-3.5">
      <p className="text-sm font-semibold text-text-primary">
        Add Supervision Note
      </p>

      {error ? (
        <ErrorAlert
          error={error}
          title="Could not save supervision note"
          onDismiss={() => setError(null)}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField label="Target Student (optional)" htmlFor="feedback-student">
          <FilterSelect
            ariaLabel="Target student"
            value={studentId}
            onValueChange={setStudentId}
            options={studentOptions}
            placeholder="Whole group"
            searchPlaceholder="Find student..."
            className="sm:w-full"
          />
        </FormField>
        <FormField label="Note Type" htmlFor="feedback-type">
          <FilterSelect
            ariaLabel="Note type"
            value={type}
            onValueChange={(value) => setType(value as AdvisorFeedbackType)}
            options={FEEDBACK_TYPE_OPTIONS}
            placeholder="Select type"
            className="sm:w-full"
          />
        </FormField>
      </div>

      <FormField label="Note" htmlFor="feedback-content" required>
        <textarea
          id="feedback-content"
          rows={2}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Record an observation, follow-up item, or recommendation for the group..."
          className="w-full rounded-none border border-border-default bg-bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary focus:outline-none"
        />
      </FormField>

      <div className="flex justify-end">
        <LoadingButton
          type="button"
          size="sm"
          isLoading={createFeedback.isPending}
          onClick={handleSave}
          className="h-9 rounded-none bg-brand-primary px-4 text-xs font-medium text-white hover:bg-brand-hover"
        >
          Save Note
        </LoadingButton>
      </div>
    </div>
  );
}
