export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "/auth/login",
    REFRESH: "/auth/refresh",
    LOGOUT: "/auth/logout",
    ME: "/auth/me",
    CHANGE_PASSWORD: "/auth/change-password",
    FIRST_LOGIN_SETUP: "/auth/first-login-setup",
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
} as const;
