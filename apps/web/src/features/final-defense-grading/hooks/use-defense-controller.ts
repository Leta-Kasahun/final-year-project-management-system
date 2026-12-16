"use client";

import { useState } from "react";
import { useDebounce } from "@/hooks";
import {
  draftGradeEntrySchema,
  submitGradeEntrySchema,
} from "../schemas";
import type {
  CreateDefensePayload,
  DefenseDetailItem,
  DefenseStatus,
  DraftGradeEntryPayload,
  SubmitGradeEntryPayload,
  UpdateDefensePayload,
} from "../types";
import {
  GRADE_MAXIMA,
  parseMarkInput,
  type StudentGradeFormRow,
} from "../utils";
import {
  useCreateDefense,
  useDefenseDetail,
  useDefenseExaminers,
  useDefenses,
  useEligibleDefenseGroups,
  useSaveDraftGrades,
  useSubmitDefenseGrades,
  useUpdateDefense,
} from "./use-defenses";

const ALL_STATUSES = "ALL";

function buildRowsFromDetail(
  detail: DefenseDetailItem,
): Record<string, StudentGradeFormRow> {
  const rows: Record<string, StudentGradeFormRow> = {};
  for (const member of detail.members) {
    const grade = detail.grades.find(
      (g) => g.studentProfileId === member.studentProfileId,
    );
    rows[member.studentProfileId] = {
      studentId: member.studentProfileId,
      expectedVersion: grade?.gradeVersion ?? 1,
      status: grade?.status ?? "DRAFT",
      documentationMark:
        grade?.documentationMark !== null && grade?.documentationMark !== undefined
          ? String(grade.documentationMark)
          : "",
      implementationMark:
        grade?.implementationMark !== null &&
        grade?.implementationMark !== undefined
          ? String(grade.implementationMark)
          : "",
      proposalMark:
        grade?.proposalMark !== null && grade?.proposalMark !== undefined
          ? String(grade.proposalMark)
          : "",
      individualMark:
        grade?.individualMark !== null && grade?.individualMark !== undefined
          ? String(grade.individualMark)
          : "",
      comments: grade?.comments ?? "",
    };
  }
  return rows;
}

export function useDefenseController() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES);
  const [sortBy, setSortBy] = useState<
    "defenseDate" | "createdAt" | "status" | "updatedAt"
  >("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [activeDefenseId, setActiveDefenseId] = useState<string | null>(null);
  const [gradeRows, setGradeRows] = useState<
    Record<string, StudentGradeFormRow>
  >({});
  const [syncedDefenseKey, setSyncedDefenseKey] = useState<string>("");
  const [gradingError, setGradingError] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const defensesQuery = useDefenses({
    page,
    limit: 10,
    sortBy,
    sortOrder,
    ...(statusFilter !== ALL_STATUSES
      ? { status: statusFilter as DefenseStatus }
      : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const eligibleGroupsQuery = useEligibleDefenseGroups(
    { page: 1, limit: 50, onlyWithoutDefense: true },
    createDialogOpen,
  );
  const examinersQuery = useDefenseExaminers(
    createDialogOpen || Boolean(activeDefenseId),
  );
  const detailQuery = useDefenseDetail(activeDefenseId);

  const createMutation = useCreateDefense();
  const updateMutation = useUpdateDefense();
  const saveDraftMutation = useSaveDraftGrades();
  const submitGradesMutation = useSubmitDefenseGrades();

  const detail = detailQuery.data;
  const currentKey = detail ? `${detail.id}:${detail.updatedAt}` : "";
  if (detail && currentKey !== syncedDefenseKey) {
    setGradeRows(buildRowsFromDetail(detail));
    setSyncedDefenseKey(currentKey);
    setGradingError(null);
  }

  const handleSort = (field: string) => {
    if (
      field !== "defenseDate" &&
      field !== "createdAt" &&
      field !== "status" &&
      field !== "updatedAt"
    ) {
      return;
    }
    if (sortBy === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
    setPage(1);
  };

  const openDefenseDetail = (defenseId: string) => {
    setActiveDefenseId(defenseId);
    setSyncedDefenseKey("");
    setGradingError(null);
  };

  const closeDefenseDetail = () => {
    setActiveDefenseId(null);
    setSyncedDefenseKey("");
    setGradingError(null);
  };

  const updateGradeRow = (
    studentId: string,
    patch: Partial<StudentGradeFormRow>,
  ) => {
    setGradingError(null);
    setGradeRows((prev) => {
      const existing = prev[studentId];
      if (!existing) return prev;
      return {
        ...prev,
        [studentId]: { ...existing, ...patch },
      };
    });
  };

  const applyGroupMarksToAllDrafts = (groupMarks: {
    documentationMark: string;
    implementationMark: string;
    proposalMark: string;
  }) => {
    setGradingError(null);
    setGradeRows((prev) => {
      const next: Record<string, StudentGradeFormRow> = {};
      for (const [sid, row] of Object.entries(prev)) {
        if (row.status === "SUBMITTED") {
          next[sid] = row;
          continue;
        }
        next[sid] = {
          ...row,
          ...(groupMarks.documentationMark.trim() !== ""
            ? { documentationMark: groupMarks.documentationMark }
            : {}),
          ...(groupMarks.implementationMark.trim() !== ""
            ? { implementationMark: groupMarks.implementationMark }
            : {}),
          ...(groupMarks.proposalMark.trim() !== ""
            ? { proposalMark: groupMarks.proposalMark }
            : {}),
        };
      }
      return next;
    });
  };

  const saveDraftGrades = async () => {
    if (!activeDefenseId) return;
    const draftRows = Object.values(gradeRows).filter(
      (r) => r.status !== "SUBMITTED",
    );
    if (draftRows.length === 0) {
      setGradingError("All student grades are already submitted and locked.");
      return;
    }

    const payloads: DraftGradeEntryPayload[] = [];
    for (const row of draftRows) {
      const doc = parseMarkInput(row.documentationMark);
      const impl = parseMarkInput(row.implementationMark);
      const prop = parseMarkInput(row.proposalMark);
      const indiv = parseMarkInput(row.individualMark);

      const candidate = {
        studentId: row.studentId,
        expectedVersion: row.expectedVersion,
        documentationMark: Number.isNaN(doc) ? -1 : doc,
        implementationMark: Number.isNaN(impl) ? -1 : impl,
        proposalMark: Number.isNaN(prop) ? -1 : prop,
        individualMark: Number.isNaN(indiv) ? -1 : indiv,
        comments: row.comments.trim() || null,
      };

      const parsed = draftGradeEntrySchema.safeParse(candidate);
      if (!parsed.success) {
        setGradingError(
          parsed.error.issues[0]?.message ??
            `Check marks limits (${GRADE_MAXIMA.DOCUMENTATION}/${GRADE_MAXIMA.IMPLEMENTATION}/${GRADE_MAXIMA.PROPOSAL}/${GRADE_MAXIMA.INDIVIDUAL})`,
        );
        return;
      }
      payloads.push({
        studentId: parsed.data.studentId,
        ...(parsed.data.expectedVersion !== undefined
          ? { expectedVersion: parsed.data.expectedVersion }
          : {}),
        ...(parsed.data.documentationMark !== undefined
          ? { documentationMark: parsed.data.documentationMark }
          : {}),
        ...(parsed.data.implementationMark !== undefined
          ? { implementationMark: parsed.data.implementationMark }
          : {}),
        ...(parsed.data.proposalMark !== undefined
          ? { proposalMark: parsed.data.proposalMark }
          : {}),
        ...(parsed.data.individualMark !== undefined
          ? { individualMark: parsed.data.individualMark }
          : {}),
        ...(parsed.data.comments !== undefined
          ? { comments: parsed.data.comments }
          : {}),
      });
    }

    await saveDraftMutation.mutateAsync({
      defenseId: activeDefenseId,
      grades: payloads,
    });
  };

  const submitFinalGrades = async () => {
    if (!activeDefenseId) return;
    const draftRows = Object.values(gradeRows).filter(
      (r) => r.status !== "SUBMITTED",
    );
    if (draftRows.length === 0) {
      setGradingError("All student grades have already been submitted.");
      return;
    }

    const payloads: SubmitGradeEntryPayload[] = [];
    for (const row of draftRows) {
      const doc = parseMarkInput(row.documentationMark);
      const impl = parseMarkInput(row.implementationMark);
      const prop = parseMarkInput(row.proposalMark);
      const indiv = parseMarkInput(row.individualMark);

      if (doc === null || impl === null || prop === null || indiv === null) {
        setGradingError(
          "All four component marks (Documentation, Implementation, Proposal, Individual) are required before submitting.",
        );
        return;
      }

      const candidate = {
        studentId: row.studentId,
        expectedVersion: row.expectedVersion,
        documentationMark: doc,
        implementationMark: impl,
        proposalMark: prop,
        individualMark: indiv,
        comments: row.comments.trim() || null,
      };

      const parsed = submitGradeEntrySchema.safeParse(candidate);
      if (!parsed.success) {
        setGradingError(
          parsed.error.issues[0]?.message ?? "Invalid component marks",
        );
        return;
      }

      payloads.push({
        studentId: parsed.data.studentId,
        ...(parsed.data.expectedVersion !== undefined
          ? { expectedVersion: parsed.data.expectedVersion }
          : {}),
        documentationMark: parsed.data.documentationMark,
        implementationMark: parsed.data.implementationMark,
        proposalMark: parsed.data.proposalMark,
        individualMark: parsed.data.individualMark,
        ...(parsed.data.comments !== undefined
          ? { comments: parsed.data.comments }
          : {}),
      });
    }

    await submitGradesMutation.mutateAsync({
      defenseId: activeDefenseId,
      grades: payloads,
    });
  };

  const createDefense = async (payload: CreateDefensePayload) => {
    const created = await createMutation.mutateAsync(payload);
    setCreateDialogOpen(false);
    openDefenseDetail(created.id);
  };

  const updateDefense = async (
    defenseId: string,
    payload: UpdateDefensePayload,
  ) => {
    await updateMutation.mutateAsync({ defenseId, payload });
  };

  return {
    page,
    search,
    statusFilter,
    sortBy,
    sortOrder,
    debouncedSearch,
    defensesQuery,
    eligibleGroupsQuery,
    examinersQuery,
    detailQuery,
    createDialogOpen,
    activeDefenseId,
    gradeRows,
    gradingError,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isSavingDraft: saveDraftMutation.isPending,
    isSubmittingGrades: submitGradesMutation.isPending,
    setPage,
    setSearch: (val: string) => {
      setSearch(val);
      setPage(1);
    },
    setStatusFilter: (val: string) => {
      setStatusFilter(val);
      setPage(1);
    },
    handleSort,
    setCreateDialogOpen,
    openDefenseDetail,
    closeDefenseDetail,
    updateGradeRow,
    applyGroupMarksToAllDrafts,
    createDefense,
    updateDefense,
    saveDraftGrades,
    submitFinalGrades,
  };
}
