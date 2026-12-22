"use client";

import { useState } from "react";
import { useDebounce } from "@/hooks";
import { examinerDecisionSchema } from "../schemas";
import type { TitleDecisionType, TitleRoundStatus } from "../types";
import {
  useRecordTitleDecision,
  useStartTitleReview,
  useTitleRoundDetail,
  useTitleRounds,
} from "./use-titles";

const ALL_STATUSES = "ALL";

export function useExaminerReviewController() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES);
  const [sortBy, setSortBy] = useState<
    "submittedAt" | "roundNumber" | "status" | "createdAt"
  >("submittedAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [activeRoundId, setActiveRoundId] = useState<string | null>(null);

  const [decisionType, setDecisionType] = useState<TitleDecisionType>("APPROVED");
  const [selectedTitleId, setSelectedTitleId] = useState<string>("");
  const [feedback, setFeedback] = useState("");
  const [titleComments, setTitleComments] = useState<Record<string, string>>({});
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const roundsQuery = useTitleRounds({
    page,
    limit,
    sortBy,
    sortOrder,
    ...(statusFilter !== ALL_STATUSES
      ? { status: statusFilter as Exclude<TitleRoundStatus, "DRAFT"> }
      : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
  });

  const detailQuery = useTitleRoundDetail(activeRoundId);
  const startReviewMutation = useStartTitleReview();
  const decisionMutation = useRecordTitleDecision();

  const handleSort = (field: string) => {
    if (
      field !== "submittedAt" &&
      field !== "roundNumber" &&
      field !== "status" &&
      field !== "createdAt"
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

  const openRoundReview = (roundId: string, currentStatus: TitleRoundStatus) => {
    setActiveRoundId(roundId);
    setDecisionType("APPROVED");
    setSelectedTitleId("");
    setFeedback("");
    setTitleComments({});
    setDecisionError(null);
    decisionMutation.reset();
    if (currentStatus === "SUBMITTED") {
      startReviewMutation.mutate(roundId);
    }
  };

  const closeRoundReview = () => {
    setActiveRoundId(null);
    setDecisionError(null);
    decisionMutation.reset();
  };

  const updateTitleComment = (titleId: string, comment: string) => {
    setTitleComments((prev) => ({ ...prev, [titleId]: comment }));
  };

  const submitDecision = async () => {
    if (!activeRoundId) return;
    const round = detailQuery.data?.round;
    if (!round) return;

    const titleReviews = round.titles
      .map((t) => ({
        titleId: t.id,
        comment: (titleComments[t.id] ?? "").trim(),
      }))
      .filter((r) => r.comment.length > 0);

    const payload = {
      decisionType,
      ...(decisionType === "APPROVED" && selectedTitleId
        ? { selectedTitleId }
        : {}),
      ...(feedback.trim() ? { feedback: feedback.trim() } : {}),
      ...(titleReviews.length > 0 ? { titleReviews } : {}),
    };

    const parsed = examinerDecisionSchema.safeParse(payload);
    if (!parsed.success) {
      setDecisionError(
        parsed.error.issues[0]?.message ?? "Please complete the decision form",
      );
      return;
    }

    setDecisionError(null);
    await decisionMutation.mutateAsync({ roundId: activeRoundId, payload });
    closeRoundReview();
  };

  const hasActiveFilters =
    Boolean(search.trim()) || statusFilter !== ALL_STATUSES;

  const resetFilters = () => {
    setSearch("");
    setStatusFilter(ALL_STATUSES);
    setPage(1);
  };

  return {
    page,
    search,
    statusFilter,
    sortBy,
    sortOrder,
    debouncedSearch,
    hasActiveFilters,
    resetFilters,
    roundsQuery,
    activeRoundId,
    detailQuery,
    decisionType,
    selectedTitleId,
    feedback,
    titleComments,
    decisionError,
    submissionError: decisionMutation.error,
    isSubmittingDecision: decisionMutation.isPending,
    setPage,
    setLimit: (nextLimit: number) => {
      setLimit(nextLimit);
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
    handleSort,
    openRoundReview,
    closeRoundReview,
    setDecisionType: (type: TitleDecisionType) => {
      setDecisionType(type);
      setDecisionError(null);
    },
    setSelectedTitleId: (id: string) => {
      setSelectedTitleId(id);
      setDecisionError(null);
    },
    setFeedback: (val: string) => {
      setFeedback(val);
      setDecisionError(null);
    },
    updateTitleComment,
    clearDecisionError: () => {
      setDecisionError(null);
      decisionMutation.reset();
    },
    submitDecision,
  };
}
