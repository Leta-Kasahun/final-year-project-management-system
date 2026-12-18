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
  const [savingSlot, setSavingSlot] = useState<number | null>(null);
  const [expandedSlots, setExpandedSlots] = useState<Record<1 | 2 | 3, boolean>>({
    1: true,
    2: false,
    3: false,
  });
  const [previewOpen, setPreviewOpen] = useState(false);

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

  const readyCount = useMemo(
    () =>
      slots.filter(
        (s) =>
          s.title.trim().length >= 3 &&
          s.description.trim().length > 0 &&
          s.hasFile,
      ).length,
    [slots],
  );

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

  const persistDraftTitles = async (silent = false) => {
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
      setExpandedSlots((prev) => ({
        1: Boolean(nextErrors[1]) || prev[1],
        2: Boolean(nextErrors[2]) || prev[2],
        3: Boolean(nextErrors[3]) || prev[3],
      }));
      setFormError(
        parsed.error.issues[0]?.message ?? "Please review your draft entries",
      );
      return null;
    }

    const saved = await saveDraftMutation.mutateAsync({
      ...(data?.group?.id ? { groupId: data.group.id } : {}),
      titles: parsed.data.titles,
      silent,
    });
    setTextOverrides({});
    return saved;
  };

  const handleSaveDraft = async () => {
    await persistDraftTitles(false);
  };

  const handleSaveSlotDraft = async (slotIndex: 1 | 2 | 3) => {
    const targetSlot = slots.find((s) => s.slotIndex === slotIndex);
    if (!targetSlot?.title.trim()) {
      const msg = `Enter a title for Option ${slotIndex} before saving`;
      setSlotErrors((prev) => ({
        ...prev,
        [slotIndex]: { ...prev[slotIndex], title: msg },
      }));
      setExpandedSlots((prev) => ({ ...prev, [slotIndex]: true }));
      return;
    }

    setSavingSlot(slotIndex);
    try {
      const saved = await persistDraftTitles(true);
      if (saved) {
        notify.success(`Title Option ${slotIndex} draft saved`);
      }
    } finally {
      setSavingSlot(null);
    }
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
      const savedRound = await persistDraftTitles(true);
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
      setExpandedSlots((prev) => ({
        1: Boolean(nextErrors[1]) || prev[1],
        2: Boolean(nextErrors[2]) || prev[2],
        3: Boolean(nextErrors[3]) || prev[3],
      }));
      setFormError(
        parsed.error.issues[0]?.message ??
          "All 3 distinct titles, descriptions, and PDFs are required",
      );
      return;
    }

    const savedRound = await persistDraftTitles(true);
    if (!savedRound) return;

    await submitRoundMutation.mutateAsync(savedRound.id);
    setTextOverrides({});
    setSlotErrors({});
    setFormError(null);
    setPreviewOpen(false);
  };

  const toggleSlot = (slotIndex: 1 | 2 | 3) => {
    setExpandedSlots((prev) => ({ ...prev, [slotIndex]: !prev[slotIndex] }));
  };

  const allSlotsExpanded =
    expandedSlots[1] && expandedSlots[2] && expandedSlots[3] && previewOpen;

  const toggleAllSlots = () => {
    const next = !allSlotsExpanded;
    setExpandedSlots({ 1: next, 2: next, 3: next });
    setPreviewOpen(next);
  };

  const openPreview = () => {
    setPreviewOpen(true);
  };

  return {
    query: groupTitlesQuery,
    data,
    draftRound,
    slots,
    readyCount,
    expandedSlots,
    previewOpen,
    setPreviewOpen,
    openPreview,
    allSlotsExpanded,
    toggleSlot,
    toggleAllSlots,
    slotErrors,
    formError,
    clearFormError: () => setFormError(null),
    uploadingSlot,
    savingSlot,
    isSavingDraft: saveDraftMutation.isPending && savingSlot === null,
    isSubmitting: submitRoundMutation.isPending,
    updateSlotField,
    handleSaveDraft,
    handleSaveSlotDraft,
    handleUploadSlotPdf,
    handleSubmitRound,
  };
}
