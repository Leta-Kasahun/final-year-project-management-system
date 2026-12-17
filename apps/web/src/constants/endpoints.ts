const RESULTS_BASE = "/results";
const resultById = (id: string) => `${RESULTS_BASE}/${encodeURIComponent(id)}`;

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "/auth/login",
    REFRESH: "/auth/refresh",
    LOGOUT: "/auth/logout",
    ME: "/auth/me",
    CHANGE_PASSWORD: "/auth/change-password",
    FIRST_LOGIN_SETUP: "/auth/first-login-setup",
  },
  RESULTS: {
    BASE: RESULTS_BASE,
    CYCLES: `${RESULTS_BASE}/cycles`,
    INGEST: `${RESULTS_BASE}/ingest`,
    PUBLISH_BATCH: `${RESULTS_BASE}/publish-batch`,
    ME: `${RESULTS_BASE}/me`,
    BY_ID: resultById,
    VALIDATE: (id: string) => `${resultById(id)}/validate`,
    INDIVIDUAL_MARK: (id: string) => `${resultById(id)}/individual-mark`,
    FINALIZE: (id: string) => `${resultById(id)}/finalize`,
    PUBLISH: (id: string) => `${resultById(id)}/publish`,
    HISTORY: (id: string) => `${resultById(id)}/history`,
  },
  USERS: {
    BASE: "/users",
    BY_ID: (id: string) => `/users/${id}`,
    STATUS: (id: string) => `/users/${id}/status`,
    RESET_PASSWORD: (id: string) => `/users/${id}/reset-password`,
  },
  PROVISIONING: {
    STUDENTS: "/provisioning/students",
    BULK_IMPORT: "/provisioning/students/bulk-import",
    TEMPLATE: "/provisioning/students/template",
  },
  ACADEMIC: {
    CYCLES: "/academic/cycles",
    REGISTRATIONS: "/academic/registrations",
    GROUPS: "/academic/groups",
    ADD_MEMBER: (groupId: string) => `/academic/groups/${groupId}/members`,
    REMOVE_MEMBER: (memberId: string) => `/academic/members/${memberId}`,
    SET_LEADER: (groupId: string, memberId: string) =>
      `/academic/groups/${groupId}/members/${memberId}/leader`,
    ASSIGN_ADVISOR: (groupId: string) => `/academic/groups/${groupId}/advisor`,
  },
  TITLES: {
    MY_GROUP: "/titles/my-group",
    SAVE_DRAFT: "/titles/rounds/draft",
    UPLOAD_SLOT_FILE: (roundId: string, slotIndex: number) =>
      `/titles/rounds/${roundId}/slots/${slotIndex}/file`,
    SUBMIT_ROUND: (roundId: string) => `/titles/rounds/${roundId}/submit`,
    ROUNDS: "/titles/rounds",
    ROUND_BY_ID: (roundId: string) => `/titles/rounds/${roundId}`,
    START_REVIEW: (roundId: string) => `/titles/rounds/${roundId}/start-review`,
    DECISION: (roundId: string) => `/titles/rounds/${roundId}/decision`,
    MONITORING: "/titles/monitoring",
    APPROVED_BY_GROUP: (groupId: string) => `/titles/groups/${groupId}/approved`,
    FILE: (titleId: string) => `/titles/files/${titleId}`,
  },
  PROPOSALS: {
    BASE: "/proposals",
    BY_ID: (id: string) => `/proposals/${id}`,
    VERSIONS: (id: string) => `/proposals/${id}/versions`,
    REVIEWS: (id: string) => `/proposals/${id}/reviews`,
    SUBMIT_REVIEW: (id: string) => `/proposals/${id}/reviews`,
  },
  WORKSPACE: {
    GROUP: (groupId: string) => `/workspace/groups/${groupId}`,
    UPLOAD_DOCUMENT: (groupId: string, type: string) =>
      `/workspace/groups/${groupId}/documents/${type}`,
    VERSION_FILE: (versionId: string) => `/workspace/versions/${versionId}/file`,
    REPOSITORY: (groupId: string) => `/workspace/groups/${groupId}/repository`,
  },
  TASKS: {
    BASE: "/tasks",
    MY_GROUPS: "/tasks/my-groups",
    BY_ID: (id: string) => `/tasks/${id}`,
    ASSIGNMENTS: (id: string) => `/tasks/${id}/assignments`,
    REMOVE_ASSIGNMENT: (taskId: string, assignmentId: string) =>
      `/tasks/${taskId}/assignments/${assignmentId}`,
    PROGRESS: (id: string) => `/tasks/${id}/progress`,
    FEEDBACK: (id: string) => `/tasks/${id}/feedback`,
  },
  SUPERVISION: {
    CONFIG: "/supervision/config",
    OVERVIEW: "/supervision/overview",
    DEPARTMENT_OVERVIEW: "/supervision/department/overview",
    GROUP: (groupId: string) => `/supervision/groups/${groupId}`,
    REPORTS: "/supervision/reports",
    REPORT: (reportId: string) => `/supervision/reports/${reportId}`,
    SUBMIT: (reportId: string) => `/supervision/reports/${reportId}/submit`,
    REVIEW: (reportId: string) => `/supervision/reports/${reportId}/review`,
    EVALUATIONS: (reportId: string) =>
      `/supervision/reports/${reportId}/evaluations`,
    FEEDBACK: "/supervision/feedback",
  },
  DEFENSES: {
    BASE: "/defenses",
    ELIGIBLE_GROUPS: "/defenses/eligible-groups",
    EXAMINERS: "/defenses/examiners",
    BY_ID: (id: string) => `/defenses/${id}`,
    GRADES: (id: string) => `/defenses/${id}/grades`,
    SUBMIT_GRADES: (id: string) => `/defenses/${id}/grades/submit`,
    HISTORY: (id: string) => `/defenses/${id}/history`,
    SRS_FILE: (id: string) => `/defenses/${id}/materials/srs`,
    GRADING_CONTRACT: (id: string) => `/defenses/${id}/grading-contract`,
  },
} as const;
