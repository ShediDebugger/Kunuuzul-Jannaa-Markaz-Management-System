import {
  Award,
  BarChart3,
  BookOpen,
  CalendarCheck,
  Compass,
  CreditCard,
  FileSpreadsheet,
  GraduationCap,
  HardDrive,
  HeartHandshake,
  Layers,
  LayoutDashboard,
  ScrollText,
  Search,
  Settings,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';

/**
 * Single source of truth for role navigation.
 *
 * - `menu`: sidebar entries (only pages that actually exist).
 * - `landing`: where the role goes after login.
 * - `allowedRoutes`: client routes the role may open; the route guard reads it.
 *
 * Where the manual menu and the backend disagree, backend behavior wins; the
 * conflicts are documented in the task report, not encoded here.
 */
export const roleNavigation = {
  admin: {
    landing: '/dashboard',
    menu: [
      { to: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
      { to: '/students', labelKey: 'nav.students', icon: GraduationCap },
      { to: '/guardians', labelKey: 'nav.guardians', icon: Users },
      { to: '/teachers', labelKey: 'nav.teachers', icon: UserCheck },
      { to: '/classes', labelKey: 'nav.classes', icon: Layers },
      { to: '/attendance', labelKey: 'nav.attendance', icon: CalendarCheck },
      { to: '/fees', labelKey: 'nav.fees', icon: CreditCard },
      { to: '/quran-progress', labelKey: 'nav.quran_progress', icon: BookOpen },
      { to: '/grades', labelKey: 'nav.grades', icon: Award },
      { to: '/promotions', labelKey: 'nav.promotions', icon: TrendingUp },
      { to: '/reports', labelKey: 'nav.reports', icon: BarChart3 },
      { to: '/supporters', labelKey: 'nav.supporters', icon: HeartHandshake },
      { to: '/users', labelKey: 'nav.users', icon: Users },
      { to: '/migration', labelKey: 'nav.migration', icon: FileSpreadsheet },
      { to: '/audit-logs', labelKey: 'nav.audit_logs', icon: ScrollText },
      { to: '/settings', labelKey: 'nav.settings', icon: Settings },
      { to: '/backup', labelKey: 'nav.backup', icon: HardDrive },
    ],
    allowedRoutes: [
      '/dashboard', '/students', '/guardians', '/teachers', '/classes', '/attendance',
      '/fees', '/quran-progress', '/grades', '/promotions', '/reports', '/supporters',
      '/users', '/settings', '/migration', '/audit-logs', '/backup',
    ],
  },

  reception: {
    landing: '/students',
    menu: [
      { to: '/students', labelKey: 'nav.students', icon: GraduationCap },
      { to: '/guardians', labelKey: 'nav.guardians', icon: Users },
      // Free-request workflow lives on the Fees page for reception.
      { to: '/fees', labelKey: 'nav.free_requests', icon: CreditCard },
    ],
    allowedRoutes: ['/students', '/guardians', '/fees', '/classes', '/teachers'],
  },

  teacher: {
    landing: '/attendance',
    menu: [
      { to: '/attendance', labelKey: 'nav.attendance', icon: CalendarCheck },
      { to: '/quran-progress', labelKey: 'nav.quran_progress', icon: BookOpen },
      { to: '/grades', labelKey: 'nav.grades', icon: Award },
    ],
    allowedRoutes: ['/students', '/attendance', '/quran-progress', '/grades'],
  },

  cashier: {
    landing: '/fees',
    menu: [
      // Payments, unpaid list and daily summary are tabs of the Fees page.
      { to: '/fees', labelKey: 'nav.fees', icon: CreditCard },
      { to: '/students', labelKey: 'nav.student_search', icon: Search },
    ],
    allowedRoutes: ['/fees', '/students'],
  },

  parent: {
    landing: '/portal',
    menu: [{ to: '/portal', labelKey: 'nav.portal', icon: Compass }],
    allowedRoutes: ['/portal', '/attendance', '/fees', '/quran-progress', '/grades'],
  },

  student: {
    landing: '/portal',
    menu: [{ to: '/portal', labelKey: 'nav.portal', icon: Compass }],
    allowedRoutes: ['/portal', '/attendance', '/quran-progress', '/grades'],
  },

  supporter: {
    landing: '/supporters',
    menu: [{ to: '/supporters', labelKey: 'nav.supporters', icon: HeartHandshake }],
    allowedRoutes: ['/supporters'],
  },
};

/**
 * @param {string} role
 * @returns {{landing: string, menu: Array<{to: string, labelKey: string, icon: any}>, allowedRoutes: string[]}|null}
 */
export const getRoleConfig = (role) => roleNavigation[role] || null;

/**
 * @param {string} role
 * @returns {string} landing route, or /login for an unknown role
 */
export const getLandingRoute = (role) => getRoleConfig(role)?.landing || '/login';

/**
 * @param {string} role
 * @returns {Array<{to: string, labelKey: string, icon: any}>}
 */
export const getMenuItems = (role) => getRoleConfig(role)?.menu || [];

/**
 * @param {string} role
 * @param {string} pathname exact app route
 * @returns {boolean}
 */
export const canAccessRoute = (role, pathname) => {
  const config = getRoleConfig(role);
  if (!config) return false;
  return config.allowedRoutes.includes(pathname);
};
