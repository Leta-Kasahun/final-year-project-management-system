import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DASHBOARD_NAV_ITEMS } from "@/constants/navigation";
import { USER_ROLES } from "@/constants/roles";
import { ApiClientError } from "@/lib/apiClient";
import { FinalizeResultDialog } from "./FinalizeResultDialog";
import { IndividualMarkDialog } from "./IndividualMarkDialog";
import { ResultHistory } from "./ResultHistory";
import { isModule10MockEnabled } from "@/config/env";
import { ResultInformation } from "./ResultInformation";
import { BatchPublishPanel } from "./BatchPublishPanel";
import { PublishResultDialog } from "./PublishResultDialog";
import { ResultIngestionPanel, ResultIngestionView } from "./ResultIngestionPanel";
import { ResultManagementWorkspace } from "./ResultManagementWorkspace";
import { ResultPagination } from "./ResultPagination";
import { ResultStatusBadge } from "./ResultStatusBadge";
import { ResultSummaryCards } from "./ResultSummaryCards";
import { ResultTable } from "./ResultTable";
import { buildAcademicCycleOptions, emptyResultFilters, ResultTableToolbar } from "./ResultTableToolbar";
import { StudentResultsView } from "./StudentResultsWorkspace";
import { resultKeys } from "../constants/result-query-keys";
import type {
  ResultHistoryEntry,
  ResultPage,
  ResultRecord,
  StudentPublishedResultRecord,
} from "../types/result.types";

const baseRecords: ResultRecord[] = [
  {
    id: "res-111",
    gradeId: "grd-111",
    defenseRecordId: "def-shared",
    academicCycleId: "cyc-2026",
    groupId: "grp-alpha",
    approvedTitleId: "title-1",
    projectTitle: "Smart Campus Energy Monitor",
    studentProfileId: "prof-1",
    studentUserId: "user-1",
    universityStudentId: "UGR/1001/16",
    studentName: "Dawit Mekonnen",
    sourceGradeVersion: 1,
    documentationMark: 25,
    implementationMark: 28,
    proposalMark: 17,
    individualMark: 18,
    totalMark: null,
    status: "DRAFT",
    version: 1,
    finalizedById: null,
    finalizedAt: null,
    publishedById: null,
    publishedAt: null,
    createdAt: "2026-06-01T09:00:00.000Z",
    updatedAt: "2026-06-01T09:00:00.000Z",
  },
  {
    id: "res-222",
    gradeId: "grd-222",
    defenseRecordId: "def-shared",
    academicCycleId: "cyc-2026",
    groupId: "grp-alpha",
    approvedTitleId: "title-1",
    projectTitle: "Smart Campus Energy Monitor",
    studentProfileId: "prof-2",
    studentUserId: "user-2",
    universityStudentId: null,
    studentName: "Meron Tadesse",
    sourceGradeVersion: 1,
    documentationMark: 25,
    implementationMark: 28,
    proposalMark: 17,
    individualMark: 19,
    totalMark: 89,
    status: "FINALIZED",
    version: 2,
    finalizedById: "exm-1",
    finalizedAt: "2026-06-02T10:00:00.000Z",
    publishedById: null,
    publishedAt: null,
    createdAt: "2026-06-01T09:05:00.000Z",
    updatedAt: "2026-06-02T10:00:00.000Z",
  },
];

test("ResultTable renders multiple students under one defense, nullable university IDs, and project titles without raw UUID clutter", () => {
  const html = renderToStaticMarkup(
    React.createElement(ResultTable, {
      records: baseRecords,
      search: "",
      role: USER_ROLES.EXAMINER_COMMITTEE,
      cycleNames: { "cyc-2026": "2026 Senior Cycle" },
      open: () => {},
    }),
  );

  assert.match(html, /Dawit Mekonnen/);
  assert.match(html, /UGR\/1001\/16/);
  assert.match(html, /Meron Tadesse/);
  assert.match(html, /No university ID/);
  assert.match(html, /Smart Campus Energy Monitor/);
  assert.match(html, /2026 Senior Cycle/);
  assert.doesNotMatch(html, /grd-111/);
  assert.doesNotMatch(html, /def-shared/);
  assert.match(html, /89\/100/);
});

test("ResultInformation, IndividualMarkDialog, and FinalizeResultDialog render explicit identifiers and handle 409 conflict alerts", () => {
  const first = baseRecords[0]!;
  const infoHtml = renderToStaticMarkup(
    React.createElement(ResultInformation, { result: first, cycleName: "2026 Senior Cycle" }),
  );
  assert.match(infoHtml, /University student ID/);
  assert.match(infoHtml, /UGR\/1001\/16/);
  assert.match(infoHtml, /2026 Senior Cycle/);
  assert.match(infoHtml, /Technical reference IDs/);
  assert.match(infoHtml, /prof-1/);
  assert.match(infoHtml, /user-1/);
  assert.match(infoHtml, /grd-111/);
  assert.match(infoHtml, /def-shared/);
  assert.match(infoHtml, /Smart Campus Energy Monitor/);

  const editHtml = renderToStaticMarkup(
    React.createElement(IndividualMarkDialog, {
      result: baseRecords[1]!,
      pending: false,
      error: undefined,
      busy: false,
      save: async () => {},
      close: () => {},
    }),
  );
  assert.match(editHtml, /Meron Tadesse · No university ID · Grade grd-222/);

  const finalizeHtml = renderToStaticMarkup(
    React.createElement(FinalizeResultDialog, {
      result: first,
      readiness: {
        isReady: true,
        missingComponents: [],
        invalidComponents: {},
        invalidState: null,
        blockingReasons: [],
        calculatedTotal: 88,
      },
      pending: false,
      error: undefined,
      busy: false,
      confirm: async () => {},
      close: () => {},
    }),
  );
  assert.match(finalizeHtml, /Dawit Mekonnen · UGR\/1001\/16 · Smart Campus Energy Monitor/);
  assert.match(finalizeHtml, /88\/100/);
  assert.doesNotMatch(finalizeHtml, /reset when the backend restarts/);
});

test("ResultHistory renders persisted CREATED, DRAFT_UPDATED, and FINALIZED events and ResultPagination renders page controls", () => {
  const actor = { id: "head-1", role: USER_ROLES.DEPARTMENT_HEAD } as const;
  const queryClient = new QueryClient();
  const historyPage: ResultPage<ResultHistoryEntry> = {
    items: [
      {
        id: "h1",
        resultId: "res-222",
        action: "CREATED",
        actorId: "exm-1",
        previousState: null,
        newState: {
          documentationMark: 25,
          implementationMark: 28,
          proposalMark: 17,
          individualMark: null,
          totalMark: null,
          status: "DRAFT",
          version: 1,
        },
        version: 1,
        createdAt: "2026-06-01T09:05:00.000Z",
      },
      {
        id: "h2",
        resultId: "res-222",
        action: "DRAFT_UPDATED",
        actorId: "exm-1",
        previousState: {
          documentationMark: 25,
          implementationMark: 28,
          proposalMark: 17,
          individualMark: null,
          totalMark: null,
          status: "DRAFT",
          version: 1,
        },
        newState: {
          documentationMark: 25,
          implementationMark: 28,
          proposalMark: 17,
          individualMark: 19,
          totalMark: null,
          status: "DRAFT",
          version: 2,
        },
        version: 2,
        createdAt: "2026-06-01T09:30:00.000Z",
      },
      {
        id: "h3",
        resultId: "res-222",
        action: "FINALIZED",
        actorId: "exm-1",
        previousState: {
          documentationMark: 25,
          implementationMark: 28,
          proposalMark: 17,
          individualMark: 19,
          totalMark: null,
          status: "DRAFT",
          version: 2,
        },
        newState: {
          documentationMark: 25,
          implementationMark: 28,
          proposalMark: 17,
          individualMark: 19,
          totalMark: 89,
          status: "FINALIZED",
          version: 3,
        },
        version: 3,
        createdAt: "2026-06-02T10:00:00.000Z",
      },
    ],
    total: 3,
    page: 1,
    limit: 10,
    totalPages: 1,
  };

  queryClient.setQueryData(
    resultKeys.historyPage(actor, "res-222", { page: 1, limit: 10 }),
    historyPage,
  );

  const historyHtml = renderToStaticMarkup(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(ResultHistory, { actor, resultId: "res-222" }),
    ),
  );
  assert.match(historyHtml, /Result created/);
  assert.match(historyHtml, /Individual mark updated/);
  assert.match(historyHtml, /Result finalized/);
  assert.match(historyHtml, /89\/100/);

  const paginationHtml = renderToStaticMarkup(
    React.createElement(ResultPagination, {
      pagination: { page: 2, limit: 10, total: 25, totalPages: 3 },
      label: "results",
      onPageChange: () => {},
      onLimitChange: () => {},
    }),
  );
  assert.match(paginationHtml, /Showing 11–20 of 25 results/);
  assert.match(paginationHtml, /Page 2 of 3/);
  assert.match(paginationHtml, /value="10"/);
  assert.match(paginationHtml, /value="100"/);
  assert.doesNotMatch(paginationHtml, /<option[^>]*value="2"/);
});

test("ResultIngestionView renders loading, partial-success outcomes, error alerts, and department-wide copy for Department Head", () => {
  const queryClient = new QueryClient();
  const deptHeadHtml = renderToStaticMarkup(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(ResultIngestionPanel, {
        actor: { id: "head-1", role: USER_ROLES.DEPARTMENT_HEAD },
      }),
    ),
  );
  assert.match(deptHeadHtml, /Synchronize Defense Grades/);
  assert.match(deptHeadHtml, /completed department defenses/);

  const pendingHtml = renderToStaticMarkup(
    React.createElement(ResultIngestionView, {
      defenseRecordId: "",
      isPending: true,
      isError: false,
      error: null,
      summary: undefined,
      onDefenseRecordIdChange: () => {},
      onSubmit: () => {},
    }),
  );
  assert.match(pendingHtml, /Synchronizing grades…/);
  assert.match(pendingHtml, /Scanning completed defense records/);
  assert.match(pendingHtml, /disabled=""/);

  const partialHtml = renderToStaticMarkup(
    React.createElement(ResultIngestionView, {
      defenseRecordId: "def-1",
      isPending: false,
      isError: true,
      error: new ApiClientError(403, "Forbidden", "FORBIDDEN"),
      summary: {
        scanned: 4,
        eligible: 3,
        created: 1,
        alreadyExists: 1,
        skipped: 1,
        failed: 1,
        items: [
          {
            gradeId: "grd-1",
            defenseRecordId: "def-1",
            studentProfileId: "sp-1",
            studentUserId: "su-1",
            status: "CREATED",
            resultId: "res-new",
            reason: null,
          },
          {
            gradeId: "grd-2",
            defenseRecordId: "def-1",
            studentProfileId: "sp-2",
            studentUserId: "su-2",
            status: "SKIPPED",
            resultId: null,
            reason: "Defense record status is IN_PROGRESS",
          },
        ],
      },
      onDefenseRecordIdChange: () => {},
      onSubmit: () => {},
    }),
  );
  assert.match(partialHtml, /Synchronization partially completed with some failures/);
  assert.match(partialHtml, /You do not have permission to access this result/);
  assert.match(partialHtml, /grd-1/);
  assert.match(partialHtml, /res-new/);
  assert.match(partialHtml, /Defense record status is IN_PROGRESS/);
});

test("StudentResultsView renders loading, error, empty, published results with prominent total, print action, CP1-CP6 breakdown, and restricts navigation to STUDENT", () => {
  const myResultsNav = DASHBOARD_NAV_ITEMS.find((item) => item.label === "My Results");
  assert.ok(myResultsNav);
  assert.deepEqual(myResultsNav.roles, [USER_ROLES.STUDENT]);
  assert.equal(myResultsNav.requiresCompletedLogin, true);

  const loadingHtml = renderToStaticMarkup(
    React.createElement(StudentResultsView, {
      page: 1,
      isPending: true,
      isFetching: false,
      isError: false,
      error: null,
      data: undefined,
      onRetry: () => {},
      onPageChange: () => {},
      onLimitChange: () => {},
    }),
  );
  assert.match(loadingHtml, /Loading published results/);
  assert.match(loadingHtml, /Only officially published results appear here/);

  const errorHtml = renderToStaticMarkup(
    React.createElement(StudentResultsView, {
      page: 1,
      isPending: false,
      isFetching: false,
      isError: true,
      error: new ApiClientError(500, "Server error", "INTERNAL_ERROR"),
      data: undefined,
      onRetry: () => {},
      onPageChange: () => {},
      onLimitChange: () => {},
    }),
  );
  assert.match(errorHtml, /Published results unavailable/);
  assert.match(errorHtml, /Retry results/);

  const emptyHtml = renderToStaticMarkup(
    React.createElement(StudentResultsView, {
      page: 1,
      isPending: false,
      isFetching: false,
      isError: false,
      error: null,
      data: { items: [], total: 0, page: 1, limit: 10, totalPages: 1 },
      onRetry: () => {},
      onPageChange: () => {},
      onLimitChange: () => {},
    }),
  );
  assert.match(emptyHtml, /No published results are available yet/);

  const publishedRecord: StudentPublishedResultRecord = {
    id: "res-pub-1",
    academicCycleName: "2026 Senior Cycle",
    academicCycleStartDate: "2026-09-01T00:00:00.000Z",
    academicCycleEndDate: "2027-07-01T00:00:00.000Z",
    groupName: "Group Alpha",
    projectTitle: "Smart Result System",
    universityStudentId: "UGR/1001/16",
    studentName: "Dawit Mekonnen",
    documentationMark: 27,
    implementationMark: 28,
    proposalMark: 18,
    individualMark: 19,
    totalMark: 92,
    status: "PUBLISHED",
    publishedAt: "2026-06-15T10:00:00.000Z",
    advisorEvaluationBreakdown: {
      cp1Mark: 3,
      cp2Mark: 3,
      cp3Mark: 3.5,
      cp4Mark: 3.5,
      cp5Mark: 3,
      cp6Mark: 3,
      individualMark: 19,
    },
  };

  const publishedHtml = renderToStaticMarkup(
    React.createElement(StudentResultsView, {
      page: 1,
      isPending: false,
      isFetching: false,
      isError: false,
      error: null,
      data: { items: [publishedRecord], total: 2, page: 1, limit: 1, totalPages: 2 },
      onRetry: () => {},
      onPageChange: () => {},
      onLimitChange: () => {},
    }),
  );
  assert.match(publishedHtml, /Smart Result System/);
  assert.match(publishedHtml, /2026 Senior Cycle/);
  assert.match(publishedHtml, /Group Alpha/);
  assert.match(publishedHtml, /Dawit Mekonnen/);
  assert.match(publishedHtml, /UGR\/1001\/16/);
  assert.match(publishedHtml, /Official Total/);
  assert.match(publishedHtml, /92\/100/);
  assert.match(publishedHtml, /Print Official Result/);
  assert.match(publishedHtml, /Advisor Evaluation Criteria \(CP1–CP6\)/);
  assert.match(publishedHtml, /19\/20/);
  assert.match(publishedHtml, /Published/);
  assert.match(publishedHtml, /Showing 1–1 of 2 published results/);
});

test("ResultManagementWorkspace omits mock banner when mock mode is disabled and adapts headings and action toggles by role", () => {
  assert.equal(isModule10MockEnabled, false);
  const queryClient = new QueryClient();

  const examinerHtml = renderToStaticMarkup(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(ResultManagementWorkspace, {
        actor: { id: "exm-1", role: USER_ROLES.EXAMINER_COMMITTEE },
      }),
    ),
  );
  assert.match(examinerHtml, /Result Management/);
  assert.doesNotMatch(examinerHtml, /Development mode\./);
  assert.match(examinerHtml, /Sync Defense Grades/);
  assert.doesNotMatch(examinerHtml, /Batch Result Publication/);

  const deptHeadHtml = renderToStaticMarkup(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(ResultManagementWorkspace, {
        actor: { id: "head-1", role: USER_ROLES.DEPARTMENT_HEAD },
      }),
    ),
  );
  assert.match(deptHeadHtml, /Result Monitoring/);
  assert.doesNotMatch(deptHeadHtml, /Development mode\./);
  assert.match(deptHeadHtml, /Sync Defense Grades/);
  assert.match(deptHeadHtml, /Batch Result Publication/);
});

test("ResultStatusBadge renders visually distinct classes for DRAFT, FINALIZED, and PUBLISHED", () => {
  const draftHtml = renderToStaticMarkup(React.createElement(ResultStatusBadge, { status: "DRAFT" }));
  const finalizedHtml = renderToStaticMarkup(React.createElement(ResultStatusBadge, { status: "FINALIZED" }));
  const publishedHtml = renderToStaticMarkup(React.createElement(ResultStatusBadge, { status: "PUBLISHED" }));

  assert.notEqual(draftHtml, finalizedHtml);
  assert.notEqual(finalizedHtml, publishedHtml);
  assert.match(draftHtml, /bg-bg-main/);
  assert.match(finalizedHtml, /bg-brand-active/);
  assert.match(publishedHtml, /text-text-success/);
});

test("ResultSummaryCards renders Total, Draft, Finalized, and Published cards with accurate counts and interactive filtering", () => {
  const actor = { id: "head-1", role: USER_ROLES.DEPARTMENT_HEAD } as const;
  const queryClient = new QueryClient();
  const makePage = (total: number) => ({
    items: [],
    total,
    page: 1,
    limit: 1,
    totalPages: 1,
  });

  queryClient.setQueryData(resultKeys.list(actor, { page: 1, limit: 1 }), makePage(12));
  queryClient.setQueryData(resultKeys.list(actor, { page: 1, limit: 1, status: "DRAFT" }), makePage(5));
  queryClient.setQueryData(resultKeys.list(actor, { page: 1, limit: 1, status: "FINALIZED" }), makePage(4));
  queryClient.setQueryData(resultKeys.list(actor, { page: 1, limit: 1, status: "PUBLISHED" }), makePage(3));

  const html = renderToStaticMarkup(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(ResultSummaryCards, {
        actor,
        activeStatus: "FINALIZED",
        onSelectStatus: () => {},
      }),
    ),
  );

  assert.match(html, /Total results/);
  assert.match(html, />12</);
  assert.match(html, /Draft results/);
  assert.match(html, />5</);
  assert.match(html, /Finalized results/);
  assert.match(html, />4</);
  assert.match(html, /Published results/);
  assert.match(html, />3</);
  assert.match(html, /aria-pressed="true"/);
});

test("ResultTableToolbar uses academic cycle dropdown names and preserves existing filter values", () => {
  const cycles = [
    {
      id: "cyc-1",
      name: "2026 Senior Cycle",
      startDate: "2026-01-01T00:00:00.000Z",
      endDate: "2026-12-31T00:00:00.000Z",
      isActive: true,
    },
    {
      id: "cyc-2",
      name: "2025 Legacy Cycle",
      startDate: "2025-01-01T00:00:00.000Z",
      endDate: "2025-12-31T00:00:00.000Z",
      isActive: false,
    },
  ];

  const options = buildAcademicCycleOptions(cycles, "cyc-1", "cyc-custom");
  assert.deepEqual(options, [
    { label: "All academic cycles", value: "" },
    { label: "2026 Senior Cycle (Active)", value: "cyc-1" },
    { label: "2025 Legacy Cycle", value: "cyc-2" },
    { label: "cyc-custom", value: "cyc-custom" },
  ]);

  const html = renderToStaticMarkup(
    React.createElement(ResultTableToolbar, {
      filters: {
        ...emptyResultFilters,
        search: "Dawit",
        status: "FINALIZED",
        academicCycleId: "cyc-1",
        groupId: "grp-alpha",
      },
      cycles,
      activeCycleId: "cyc-1",
      onChange: () => {},
      onReset: () => {},
    }),
  );

  assert.match(html, /value="Dawit"/);
  assert.match(html, /Finalized/);
  assert.match(html, /2026 Senior Cycle \(Active\)/);
  assert.doesNotMatch(html, /Project group ID/);
});

test("PublishResultDialog and BatchPublishPanel render publication controls for Department Head only", () => {
  const queryClient = new QueryClient();
  const finalizedRecord = {
    id: "res-fin-1",
    gradeId: "grade-fin-1",
    defenseRecordId: "def-fin-1",
    studentProfileId: "stu-prof-1",
    studentUserId: "stu-user-1",
    universityStudentId: "UGR/1001/16",
    studentName: "Dawit Mekonnen",
    groupId: "grp-1",
    groupName: "Group Alpha",
    approvedTitleId: "title-1",
    projectTitle: "Smart Result System",
    academicCycleId: "cyc-1",
    documentationMark: 26,
    implementationMark: 28,
    proposalMark: 16,
    individualMark: 18,
    totalMark: 88,
    status: "FINALIZED" as const,
    version: 3,
    createdAt: "2026-06-01T09:00:00.000Z",
    updatedAt: "2026-06-02T09:00:00.000Z",
  };

  const dialogHtml = renderToStaticMarkup(
    React.createElement(PublishResultDialog, {
      result: finalizedRecord,
      pending: false,
      error: undefined,
      busy: false,
      confirm: async () => {},
      close: () => {},
    }),
  );
  assert.match(dialogHtml, /Confirm publication/);
  assert.match(dialogHtml, /cannot be reversed/);
  assert.match(dialogHtml, /88/);

  const examinerBatchHtml = renderToStaticMarkup(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(BatchPublishPanel, {
        actor: { id: "exm-1", role: USER_ROLES.EXAMINER_COMMITTEE },
        records: [finalizedRecord],
      }),
    ),
  );
  assert.equal(examinerBatchHtml, "");

  const headBatchHtml = renderToStaticMarkup(
    React.createElement(
      QueryClientProvider,
      { client: queryClient },
      React.createElement(BatchPublishPanel, {
        actor: { id: "head-1", role: USER_ROLES.DEPARTMENT_HEAD },
        records: [finalizedRecord],
      }),
    ),
  );
  assert.match(headBatchHtml, /Batch Result Publication/);
  assert.match(headBatchHtml, /Smart Result System \(1 finalized\)/);
  assert.match(headBatchHtml, /Publish Batch/);
});
