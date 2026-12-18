"use client";

import { useMemo, useState } from "react";
import { notify } from "@/shared/utils";
import {
  fullRoundSubmissionSchema,
  saveDraftSchema,
  validateTitlePdfFile,
} from "../schemas";
import {
  buildDraftSlotsFromRound,
  type DraftSlotFormState,
} from "../utils";
import {
  useMyGroupTitles,
  useSaveTitleDraft,
  useSubmitTitleRound,
  useUploadTitleSlotPdf,
} from "./use-titles";

export type SlotFieldErrors = Record<
  number,
  { title?: string; description?: string; file?: string }
>;

type DraftTextOverrides = Partial<
  Record<1 | 2 | 3, { title?: string; description?: string }>
>;

export function useTitleDraftController() {
  const groupTitlesQuery = useMyGroupTitles();
  const saveDraftMutation = useSaveTitleDraft();
  const uploadPdfMutation = useUploadTitleSlotPdf();
  const submitRoundMutation = useSubmitTitleRound();

  const data = groupTitlesQuery.data;
  const draftRound =
    data?.activeRound?.status === "DRAFT" ? data.activeRound : null;

  const [textOverrides, setTextOverrides] = useState<DraftTextOverrides>({});
  const [slotErrors, setSlotErrors] = useState<SlotFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);

  const slots: DraftSlotFormState[] = useMemo(() => {
    const base = buildDraftSlotsFromRound(draftRound);
    return base.map((slot) => {
      const override = textOverrides[slot.slotIndex];
      if (!override) return slot;
      return {
        ...slot,
        title: override.title ?? slot.title,
        description: override.description ?? slot.description,
      };
    });
  }, [draftRound, textOverrides]);

  const updateSlotField = (
    slotIndex: 1 | 2 | 3,
    field: "title" | "description",
    value: string,
  ) => {
    setTextOverrides((prev) => ({
      ...prev,
      [slotIndex]: { ...prev[slotIndex], [field]: value },
    }));
    setSlotErrors((prev) => {
      const current = prev[slotIndex];
      if (!current) return prev;
      return { ...prev, [slotIndex]: { ...current, [field]: undefined } };
    });
    setFormError(null);
  };

  const persistDraftTitles = async () => {
    const filled = slots
      .filter((s) => s.title.trim().length > 0 || s.description.trim().length > 0)
      .map((s) => ({
        slotIndex: s.slotIndex,
        title: s.title.trim(),
        description: s.description.trim(),
      }));

    const parsed = saveDraftSchema.safeParse({ titles: filled });
    if (!parsed.success) {
      const nextErrors: SlotFieldErrors = {};
      for (const issue of parsed.error.issues) {
        const idx = issue.path[1];
        const field = issue.path[2];
        if (typeof idx === "number" && filled[idx]) {
          const slotNum = filled[idx].slotIndex;
          const prevSlotErr = nextErrors[slotNum] ?? {};
          if (field === "title" || field === "description") {
            nextErrors[slotNum] = { ...prevSlotErr, [field]: issue.message };
          }
        }
      }
      setSlotErrors(nextErrors);
      setFormError(
        parsed.error.issues[0]?.message ?? "Please review your draft entries",
      );
      return null;
    }

    const saved = await saveDraftMutation.mutateAsync({
      ...(data?.group?.id ? { groupId: data.group.id } : {}),
      titles: parsed.data.titles,
    });
    setTextOverrides({});
    return saved;
  };

  const handleSaveDraft = async () => {
    await persistDraftTitles();
  };

  const handleUploadSlotPdf = async (slotIndex: 1 | 2 | 3, file: File | null) => {
    if (!file) return;
    const fileError = validateTitlePdfFile(file);
    if (fileError) {
      setSlotErrors((prev) => ({
        ...prev,
        [slotIndex]: { ...prev[slotIndex], file: fileError },
      }));
      notify.error(fileError);
      return;
    }

    const targetSlot = slots.find((s) => s.slotIndex === slotIndex);
    if (!targetSlot?.title.trim()) {
      const msg = `Enter Title ${slotIndex} before attaching its PDF`;
      setSlotErrors((prev) => ({
        ...prev,
        [slotIndex]: { ...prev[slotIndex], title: msg },
      }));
      return;
    }

    setUploadingSlot(slotIndex);
    try {
      const savedRound = await persistDraftTitles();
      if (!savedRound) return;
      await uploadPdfMutation.mutateAsync({
        roundId: savedRound.id,
        slotIndex,
        file,
      });
      setSlotErrors((prev) => ({
        ...prev,
        [slotIndex]: { ...prev[slotIndex], file: undefined },
      }));
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSubmitRound = async () => {
    const savedRound = await persistDraftTitles();
    if (!savedRound) return;

    const candidate = slots.map((s) => ({
      slotIndex: s.slotIndex,
      title: s.title.trim(),
      description: s.description.trim(),
      hasFile: s.hasFile,
    }));

    const parsed = fullRoundSubmissionSchema.safeParse({ titles: candidate });
    if (!parsed.success) {
      const nextErrors: SlotFieldErrors = {};
      for (const issue of parsed.error.issues) {
        const idx = issue.path[1];
        const field = issue.path[2];
        if (typeof idx === "number" && candidate[idx]) {
          const slotNum = candidate[idx].slotIndex;
          const prevSlotErr = nextErrors[slotNum] ?? {};
          if (field === "title" || field === "description") {
            nextErrors[slotNum] = { ...prevSlotErr, [field]: issue.message };
          } else if (field === "hasFile") {
            nextErrors[slotNum] = { ...prevSlotErr, file: issue.message };
          }
        }
      }
      setSlotErrors(nextErrors);
      setFormError(
        parsed.error.issues[0]?.message ??
          "All 3 distinct titles, descriptions, and PDFs are required",
      );
      return;
    }

    await submitRoundMutation.mutateAsync(savedRound.id);
    setTextOverrides({});
    setSlotErrors({});
    setFormError(null);
  };

  return {
    query: groupTitlesQuery,
    data,
    draftRound,
    slots,
    slotErrors,
    formError,
    uploadingSlot,
    isSavingDraft: saveDraftMutation.isPending,
    isSubmitting: submitRoundMutation.isPending,
    updateSlotField,
    handleSaveDraft,
    handleUploadSlotPdf,
    handleSubmitRound,
  };
}
