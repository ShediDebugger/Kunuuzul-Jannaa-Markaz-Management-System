import { getToken, clearToken } from '../utils/tokenStore';

const API_BASE = '/api';

let redirectingToLogin = false;

/**
 * A 401 (other than a failed login) means the session is gone: clear the token
 * and send the user to /login once, remembering the page to return to.
 * A 403 is NOT handled here: the session stays and the screen shows NoAccess.
 */
export function handleUnauthorized(status, { isLoginRequest = false } = {}) {
  if (status !== 401 || isLoginRequest) return;
  clearToken();
  if (redirectingToLogin || typeof window === 'undefined') return;
  const { pathname, search } = window.location;
  if (pathname === '/login') return;
  redirectingToLogin = true;
  const from = `${pathname}${search}`;
  window.location.assign(`/login?redirect=${encodeURIComponent(from)}`);
}

/**
 * Authenticated fetch for non-JSON responses (e.g. private photos).
 * Uses the same token helper and the same 401 handling as request().
 */
export async function authorizedFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(path, { ...options, headers });
  handleUnauthorized(response.status);
  return response;
}

/**
 * Standard HTTP Request Wrapper
 * Authentication and data access are always controlled by the backend.
 */
async function request(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  handleUnauthorized(response.status, { isLoginRequest: endpoint === '/auth/login' });

  let data = null;
  try {
    data = await response.json();
  } catch (parseError) {
    if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
    throw parseError;
  }

  if (!response.ok) {
    const error = new Error(data?.message || 'API request failed');
    error.status = response.status;
    error.data = data?.data ?? null;
    error.errors = Array.isArray(data?.errors)
      ? data.errors
      : (Array.isArray(data?.data) ? data.data : []);
    throw error;
  }
  return data;
}


export const api = {
  // Authentication (M1)
  auth: {
    login: (credentials) =>
      request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),
    me: () => request('/auth/me'),
    changePassword: (passwords) =>
      request('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(passwords),
      }),
  },

  // Users (Admin)
  users: {
    getAll: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/users${query ? `?${query}` : ''}`);
    },
    getById: (id) => request(`/users/${id}`),
    create: (userData) =>
      request('/users', {
        method: 'POST',
        body: JSON.stringify(userData),
      }),
    update: (id, userData) =>
      request(`/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify(userData),
      }),
    resetPassword: (id, newPassword) =>
      request(`/users/${id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ newPassword }),
      }),
  },

  // Academics (M4: Levels, Sessions, Academic Years, Sections)
  academics: {
    getLevels: () => request('/academics/levels'),
    createLevel: (data) =>
      request('/academics/levels', { method: 'POST', body: JSON.stringify(data) }),
    updateLevel: (id, data) =>
      request(`/academics/levels/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    deleteLevel: (id) =>
      request(`/academics/levels/${id}`, { method: 'DELETE' }),

    getSessions: () => request('/academics/sessions'),
    createSession: (data) =>
      request('/academics/sessions', { method: 'POST', body: JSON.stringify(data) }),

    getAcademicYears: () => request('/academics/academic-years'),
    createAcademicYear: (data) =>
      request('/academics/academic-years', { method: 'POST', body: JSON.stringify(data) }),
    setCurrentAcademicYear: (id) =>
      request(`/academics/academic-years/${id}/set-current`, { method: 'PUT' }),

    getSections: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/academics/sections${query ? `?${query}` : ''}`);
    },
    createSection: (data) =>
      request('/academics/sections', { method: 'POST', body: JSON.stringify(data) }),
  },

  // Guardians (M3)
  guardians: {
    getAll: (params = {}) => {
      const filters = Object.fromEntries(
        Object.entries(params).filter(([, value]) =>
          value !== undefined &&
          value !== null &&
          value !== '' &&
          value !== 'undefined' &&
          value !== 'null'
        )
      );
      const query = new URLSearchParams(filters).toString();
      return request(`/guardians${query ? `?${query}` : ''}`);
    },
    getById: (id) => request(`/guardians/${id}`),
    findByPhone: (phone) => request(`/guardians/by-phone?phone=${encodeURIComponent(phone)}`),
    create: (data) =>
      request('/guardians', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) =>
      request(`/guardians/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id) =>
      request(`/guardians/${id}`, { method: 'DELETE' }),
  },

  // Teachers (M5)
  teachers: {
    getAll: (params = {}) => {
      const filters = Object.fromEntries(
        Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '')
      );
      const query = new URLSearchParams(filters).toString();
      return request(`/teachers${query ? `?${query}` : ''}`);
    },
    getById: (id) => request(`/teachers/${id}`),
    create: (data) =>
      request('/teachers', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) =>
      request(`/teachers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    assignSections: (id, section_ids) =>
      request(`/teachers/${id}/assign-sections`, {
        method: 'POST',
        body: JSON.stringify({ section_ids }),
      }),
  },

  // Students (M2)
  students: {
    getAll: (params = {}) => {
      const filters = Object.fromEntries(
        Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '')
      );
      const query = new URLSearchParams(filters).toString();
      return request(`/students${query ? `?${query}` : ''}`);
    },
    getById: (id) => request(`/students/${id}`),
    checkDuplicate: (params) => {
      const query = new URLSearchParams(params).toString();
      return request(`/students/check-duplicate?${query}`);
    },
    register: (data) =>
      request('/students', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) =>
      request(`/students/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    scheduleSessionChange: (id, data) =>
      request(`/students/${id}/session-change`, { method: 'POST', body: JSON.stringify(data) }),
    toggleStatus: (id, status) =>
      request(`/students/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    reviewRegistration: (id, decision) =>
      request(`/students/${id}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ decision }),
      }),
  },

  // Fees and Payments (M7)
  fees: {
    buildQuery(params = {}) {
      const filters = Object.fromEntries(
        Object.entries(params).filter(([, value]) =>
          value !== undefined &&
          value !== null &&
          value !== '' &&
          value !== 'undefined' &&
          value !== 'null'
        )
      );
      return new URLSearchParams(filters).toString();
    },
    getPlans: () => request('/fees/plans'),
    savePlan: (data) =>
      request('/fees/plans', { method: 'POST', body: JSON.stringify(data) }),
    getStudentFee: (studentId, params = {}) => {
      const query = api.fees.buildQuery(params);
      return request(`/fees/student/${studentId}${query ? `?${query}` : ''}`);
    },
    recordPayment: (data) =>
      request('/fees/payments', { method: 'POST', body: JSON.stringify(data) }),
    applyCredit: (data) =>
      request('/fees/credits/apply', { method: 'POST', body: JSON.stringify(data) }),
    getAllPayments: (params = {}) => {
      const query = api.fees.buildQuery(params);
      return request(`/fees/payments${query ? `?${query}` : ''}`);
    },
    getPaymentById: (id) => request(`/fees/payments/${id}`),
    reversePayment: (id, reason) =>
      request(`/fees/payments/${id}/reverse`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
    getDailySummary: (date) =>
      request(`/fees/daily-summary${date ? `?date=${encodeURIComponent(date)}` : ''}`),
    getUnpaidList: (params = {}) => {
      const query = api.fees.buildQuery(params);
      return request(`/fees/unpaid-list${query ? `?${query}` : ''}`);
    },
    getFreeRequests: (status) =>
      request(`/fees/free-requests${status ? `?status=${encodeURIComponent(status)}` : ''}`),
    createFreeRequest: (data) =>
      request('/fees/free-requests', { method: 'POST', body: JSON.stringify(data) }),
    decideFreeRequest: (id, decision) =>
      request(`/fees/free-requests/${id}/decision`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      }),
    getCreditLedger: (studentId) => request(`/fees/credits/${studentId}/history`),
    correctCredit: (data) =>
      request('/fees/credits/correct', { method: 'POST', body: JSON.stringify(data) }),
    reverseCredit: (data) =>
      request('/fees/credits/reverse', { method: 'POST', body: JSON.stringify(data) }),
  },

  // Settings (M14)
  settings: {
    get: () => request('/settings'),
    update: (settings) =>
      request('/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      }),
  },

  // Migration, Audit Log, Backup (M15 / Phase 4)
  migration: {
    preview: (rows) =>
      request('/migration/preview', { method: 'POST', body: JSON.stringify({ rows }) }),
    execute: (validRows) =>
      request('/migration/execute', { method: 'POST', body: JSON.stringify({ validRows }) }),
    getAuditLogs: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/migration/audit-logs${query ? `?${query}` : ''}`);
    },
    createBackup: () => request('/migration/backup'),
    exportData: (dataset) => request(`/migration/export/${dataset}`),
  },

  // Attendance (M6)
  attendance: {
    recordBulk: (data) =>
      request('/attendance/bulk', { method: 'POST', body: JSON.stringify(data) }),
    getSectionAttendance: (sectionId, date) =>
      request(`/attendance/section/${sectionId}${date ? `?date=${encodeURIComponent(date)}` : ''}`),
    getStudentAttendance: (studentId, params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/attendance/student/${studentId}${query ? `?${query}` : ''}`);
    },
    getSectionSummary: (sectionId, month) =>
      request(`/attendance/section/${sectionId}/summary${month ? `?month=${encodeURIComponent(month)}` : ''}`),
  },

  // Quran Progress (M8)
  quranProgress: {
    addProgress: (data) =>
      request('/quran-progress', { method: 'POST', body: JSON.stringify(data) }),
    getSectionProgress: (sectionId) =>
      request(`/quran-progress/section/${sectionId}`),
    getStudentProgress: (studentId, params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/quran-progress/student/${studentId}${query ? `?${query}` : ''}`);
    },
    getStats: () => request('/quran-progress/stats'),
  },

  // Grades & Report Cards (M9)
  grades: {
    recordGrade: (data) =>
      request('/grades', { method: 'POST', body: JSON.stringify(data) }),
    recordBatch: (data) =>
      request('/grades/batch', { method: 'POST', body: JSON.stringify(data) }),
    getSectionGrades: (sectionId, params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/grades/section/${sectionId}${query ? `?${query}` : ''}`);
    },
    getStudentReportCard: (studentId, params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/grades/student/${studentId}/report-card${query ? `?${query}` : ''}`);
    },
    setTermLock: (data) =>
      request('/grades/lock-term', { method: 'POST', body: JSON.stringify(data) }),
  },

  // Student Promotions (M10)
  promotions: {
    getProposal: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/promotions/proposal${query ? `?${query}` : ''}`);
    },
    execute: (data) =>
      request('/promotions/execute', { method: 'POST', body: JSON.stringify(data) }),
    getHistory: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/promotions/history${query ? `?${query}` : ''}`);
    },
  },

  // Reports (M13)
  reports: {
    getDashboard: () => request('/reports/dashboard'),
    getExportData: (reportType) => request(`/reports/export/${reportType}`),
  },

  // Supporters & Donations (M12)
  supporters: {
    recordDonation: (data) =>
      request('/supporters/donations', { method: 'POST', body: JSON.stringify(data) }),
    getDonations: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/supporters/donations${query ? `?${query}` : ''}`);
    },
    getAchievements: () => request('/supporters/achievements'),
  },

  // Parent & Student Portal (M11)
  portal: {
    getParentDashboard: () => request('/portal/parent'),
    getStudentDashboard: () => request('/portal/student'),
  },
};

export default api;
