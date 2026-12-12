const publishedService = "https://timetablekl-back.duckdns.org";
const publishedLogin = publishedService + "/fetch-timetable";
const loginEndpoint = import.meta.env.VITE_FETCH_URL?.trim() || publishedLogin;

// Keep custom deployments on their configured services. An explicit empty override disables a module.
function serviceEndpoint(override, route) {
  return override?.trim() ?? (loginEndpoint === publishedLogin ? publishedService + "/" + route : undefined);
}

export const API_CONFIG = {
  // Login/Data fetch endpoint (also fetches timetable)
  FETCH_URL: loginEndpoint,

  // Attendance fetch endpoint
  ATTENDANCE_URL: serviceEndpoint(import.meta.env.VITE_ATTENDANCE_URL, "fetch-attendance"),

  // Seating plan fetch endpoint
  SEATING_URL: serviceEndpoint(import.meta.env.VITE_SEATING, "fetch-seating-plan"),

  // Register detail (lazy-load on click) endpoint
  REGISTER_DETAIL_URL: serviceEndpoint(import.meta.env.VITE_REGISTER_DETAIL_URL, "fetch-register-detail"),

  // CGPA summary (all graded courses)
  CGPA_URL: serviceEndpoint(import.meta.env.VITE_CGPA_URL, "fetch-cgpa"),

  // Per-course marks scorecard (lazy-load via target_href)
  MARKS_DETAIL_URL: serviceEndpoint(import.meta.env.VITE_MARKS_DETAIL_URL, "fetch-marks-detail"),

  // Course internals: list of courses and their evaluation components
  INTERNALS_URL: serviceEndpoint(import.meta.env.VITE_INTERNALS_URL, "fetch-internals"),

  // Course internals: raw marks table for one component (lazy-load via target_href)
  INTERNAL_COMPONENT_URL: serviceEndpoint(import.meta.env.VITE_INTERNAL_COMPONENT_URL, "fetch-internal-component"),

  // ERP profile + hostel status (decides whether hostel-only features like outpass are shown)
  PROFILE_URL: serviceEndpoint(import.meta.env.VITE_PROFILE_URL, "fetch-profile"),

  // Hostel outpass: list, allowed in-times, apply (local hours / home days)
  OUTPASS_URL: serviceEndpoint(import.meta.env.VITE_OUTPASS_URL, "fetch-outpass"),
  OUTPASS_INTIMES_URL: serviceEndpoint(import.meta.env.VITE_OUTPASS_INTIMES_URL, "outpass-in-times"),
  OUTPASS_LOCAL_URL: serviceEndpoint(import.meta.env.VITE_OUTPASS_LOCAL_URL, "apply-outpass-local"),
  OUTPASS_HOME_URL: serviceEndpoint(import.meta.env.VITE_OUTPASS_HOME_URL, "apply-outpass-home"),

  // Course handouts: the semester's list, and one parsed handout (lazy-load via target_href)
  HANDOUTS_URL: serviceEndpoint(import.meta.env.VITE_HANDOUTS_URL, "fetch-handouts"),
  HANDOUT_DETAIL_URL: serviceEndpoint(import.meta.env.VITE_HANDOUT_DETAIL_URL, "fetch-handout-detail"),

  // Free classrooms (Vijayawada): every room's booked slots in one small response
  ROOMS_URL: serviceEndpoint(import.meta.env.VITE_ROOMS_URL, "room-schedule"),
};

// Semester mapping
export const SEMESTER_MAP = {
  'odd': '1',
  'even': '2',
  'summer': '3',
  // - Term3 uses semester_id=4
  'term3': '4',
};

export const getAcademicYearCode = (academicYear) => {
  if (academicYear == '2026-27') return '29';
  const firstYear = parseInt(academicYear.split('-')[0]);
  return (16 + (firstYear - 2024) * 3).toString();
};

// Helper: reads stored session cookies (getCookies is an alias for getStoredCookies)
import { getCookies } from "../../utils/storage.js";

const _getStoredCookies = () => {
  const cookies = getCookies();
  return {
    php_sess_id: cookies?.PHPSESSID || "",
    csrf_cookie: cookies?._csrf_token || cookies?._csrf || "",
    device_id:   cookies?.kl_erp_device_id || "",
    server_id:   cookies?.SERVERID || "erp3",
  };
};

/** @param {FormData} form @param {{ useStoredCookies?: boolean }} options */
const _appendSessionCookies = (form, { useStoredCookies = true } = {}) => {
  if (!useStoredCookies) {
    form.append("php_sess_id", "");
    form.append("csrf_cookie", "");
    form.append("device_id", "");
    form.append("server_id", "erp3");
    return;
  }
  const stored = _getStoredCookies();
  form.append("php_sess_id", stored.php_sess_id);
  form.append("csrf_cookie", stored.csrf_cookie);
  form.append("device_id", stored.device_id);
  form.append("server_id", stored.server_id);
};

// Helper function to get form data with common fields
// Now includes username, password AND cookie fields for self-healing backend
// Pass { useStoredCookies: false } for friend/other-account requests (cold login).
export const getFormData = (
  username,
  password,
  captcha,
  semester,
  academicYear,
  sessionId,
  options = {}
) => {
  const form = new FormData();
  form.append("username", username);
  form.append("password", password);
  form.append("academic_year_code", getAcademicYearCode(academicYear));
  form.append("semester_id", SEMESTER_MAP[semester] || SEMESTER_MAP["even"]);

  _appendSessionCookies(form, options);

  return form;
};

// Helper function to get current academic year options
export const getCurrentAcademicYearOptions = () => {
  const currentYear = new Date().getFullYear();
  const options = [];

  // Add current year and previous year
  options.push(`${currentYear - 1}-${currentYear.toString().slice(-2)}`);
  options.push(`${currentYear}-${(currentYear + 1).toString().slice(-2)}`);

  return options;
};

// Helper function to get form data for seating plan
// Now includes cookie fields for self-healing backend
export const getSeatingFormData = (username, password, captcha, sessionId, options = {}) => {
  const form = new FormData();
  form.append("username", username);
  form.append("password", password);

  _appendSessionCookies(form, options);

  return form;
};

// Helper function to get form data for register detail (lazy fetch)
export const getRegisterDetailFormData = (username, password, registerHref, options = {}) => {
  const form = new FormData();
  form.append("username", username);
  form.append("password", password);
  form.append("register_href", registerHref);

  _appendSessionCookies(form, options);

  return form;
};

// Helper function to get form data for marks detail (lazy fetch)
export const getMarksDetailFormData = (username, password, targetHref, options = {}) => {
  const form = new FormData();
  form.append("username", username);
  form.append("password", password);
  form.append("target_href", targetHref);

  _appendSessionCookies(form, options);

  return form;
};
