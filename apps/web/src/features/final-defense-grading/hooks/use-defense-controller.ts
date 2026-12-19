"use client";

import { useMemo, useState } from "react";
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
  useDefenseAcademicCycles,
  useDefenseDetail,
  useDefenseExaminers,
  useDefenses,
  useEligibleDefenseGroups,
  useSaveDraftGrades,
  useSubmitDefenseGrades,
  useUpdateDefense,
} from "./use-defenses";

const ALL_FILTER = "ALL";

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
      comments: grade?.comments ?? "",
    };
  }
  return rows;
}

export function useDefenseController() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(ALL_FILTER);
  const [examinerFilter, setExaminerFilter] = useState<string>(ALL_FILTER);
  const [cycleFilter, setCycleFilter] = useState<string>(ALL_FILTER);
  const [eligibleGroupSearch, setEligibleGroupSearch] = useState("");
  const [sortBy, setSortBy] = useState<
    "defenseDate" | "createdAt" | "status" | "updatedAt"
  >("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [activeDefenseId, setActiveDefenseId] = useState<string | null>(null);
  const [draftState, setDraftState] = useState<{
    key: string;
    rows: Record<string, StudentGradeFormRow>;
  } | null>(null);
  const [gradingError, setGradingError] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search, 300);
  const debouncedGroupSearch = useDebounce(eligibleGroupSearch, 300);

  const defensesQuery = useDefenses({
    page,
    limit,
    sortBy,
    sortOrder,
    ...(statusFilter !== ALL_FILTER
      ? { status: statusFilter as DefenseStatus }
      : {}),
    ...(examinerFilter !== ALL_FILTER ? { examinerId: examinerFilter } : {}),
    ...(cycleFilter !== ALL_FILTER ? { cycleId: cycleFilter } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const eligibleGroupsQuery = useEligibleDefenseGroups(
    {
      page: 1,
      limit: 100,
      onlyWithoutDefense: true,
      ...(debouncedGroupSearch ? { search: debouncedGroupSearch } : {}),
    },
    createDialogOpen,
  );
  const examinersQuery = useDefenseExaminers(true);
  const cyclesQuery = useDefenseAcademicCycles();
  const detailQuery = useDefenseDetail(activeDefenseId);

  const createMutation = useCreateDefense();
  const updateMutation = useUpdateDefense();
  const saveDraftMutation = useSaveDraftGrades();
  const submitGradesMutation = useSubmitDefenseGrades();

  const detail = detailQuery.data;
  const currentKey = detail ? `${detail.id}:${detail.updatedAt}` : "";
  const hasUnsavedChanges = Boolean(
    detail && draftState && draftState.key === currentKey,
  );
  const gradeRows = useMemo(() => {
    if (!detail) return {};
    if (draftState && draftState.key === currentKey) return draftState.rows;
    return buildRowsFromDetail(detail);
  }, [detail, currentKey, draftState]);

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
    setDraftState(null);
    setGradingError(null);
  };

  const closeDefenseDetail = () => {
    setActiveDefenseId(null);
    setDraftState(null);
    setGradingError(null);
  };

  const updateGradeRow = (
    studentId: string,
    patch: Partial<StudentGradeFormRow>,
  ) => {
    if (!detail) return;
    setGradingError(null);
    setDraftState((prev) => {
      const base =
        prev && prev.key === currentKey ? prev.rows : buildRowsFromDetail(detail);
      const existing = base[studentId];
      if (!existing) return prev;
      return {
        key: currentKey,
        rows: {
          ...base,
          [studentId]: { ...existing, ...patch },
        },
      };
    });
  };

  const applyGroupMarksToAllDrafts = (groupMarks: {
    documentationMark: string;
    implementationMark: string;
    proposalMark: string;
  }) => {
    if (!detail) return;
    setGradingError(null);
    setDraftState((prev) => {
      const base =
        prev && prev.key === currentKey ? prev.rows : buildRowsFromDetail(detail);
      const next: Record<string, StudentGradeFormRow> = {};
      for (const [sid, row] of Object.entries(base)) {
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
      return { key: currentKey, rows: next };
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

      if (Number.isNaN(doc) || Number.isNaN(impl) || Number.isNaN(prop)) {
        setGradingError("All entered marks must be valid numbers.");
        return;
      }

      const candidate = {
        studentId: row.studentId,
        expectedVersion: row.expectedVersion,
        documentationMark: doc,
        implementationMark: impl,
        proposalMark: prop,
        comments: row.comments.trim() || null,
      };

      const parsed = draftGradeEntrySchema.safeParse(candidate);
      if (!parsed.success) {
        setGradingError(
          parsed.error.issues[0]?.message ??
            `Check marks limits (${GRADE_MAXIMA.DOCUMENTATION}/${GRADE_MAXIMA.IMPLEMENTATION}/${GRADE_MAXIMA.PROPOSAL})`,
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

      if (doc === null || impl === null || prop === null) {
        setGradingError(
          "All three examiner component marks (Documentation, Implementation, Proposal) are required before submitting.",
        );
        return;
      }

      const candidate = {
        studentId: row.studentId,
        expectedVersion: row.expectedVersion,
        documentationMark: doc,
        implementationMark: impl,
        proposalMark: prop,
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

  const clearFilters = () => {
    setSearch("");
    setStatusFilter(ALL_FILTER);
    setExaminerFilter(ALL_FILTER);
    setCycleFilter(ALL_FILTER);
    setPage(1);
  };

  return {
    page,
    limit,
    search,
    statusFilter,
    examinerFilter,
    cycleFilter,
    eligibleGroupSearch,
    sortBy,
    sortOrder,
    debouncedSearch,
    defensesQuery,
    eligibleGroupsQuery,
    examinersQuery,
    cyclesQuery,
    detailQuery,
    createDialogOpen,
    activeDefenseId,
    gradeRows,
    hasUnsavedChanges,
    gradingError,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isSavingDraft: saveDraftMutation.isPending,
    isSubmittingGrades: submitGradesMutation.isPending,
    setPage,
    setLimit: (val: number) => {
      setLimit(val);
      setPage(1);
    },
    setSearch: (val: string) => {
      setSearch(val);
      setPage(1);
    },
    setStatusFilter: (val: string) => {
      setStatusFilter(val);
      setPage(1);
    },
    setExaminerFilter: (val: string) => {
      setExaminerFilter(val);
      setPage(1);
    },
    setCycleFilter: (val: string) => {
      setCycleFilter(val);
      setPage(1);
    },
    setEligibleGroupSearch,
    clearFilters,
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
