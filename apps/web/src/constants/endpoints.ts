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
  PROPOSALS: {
    BASE: "/proposals",
    BY_ID: (id: string) => `/proposals/${id}`,
    VERSIONS: (id: string) => `/proposals/${id}/versions`,
    REVIEWS: (id: string) => `/proposals/${id}/reviews`,
    SUBMIT_REVIEW: (id: string) => `/proposals/${id}/reviews`,
  },
} as const;
