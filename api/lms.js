import { randomBytes, createCipheriv, createDecipheriv } from "node:crypto";
import { Buffer } from "node:buffer";
import { coursePeriod, validPeriod } from "../utils/lmsPeriod.js";

const site = "https://lms.kluniversity.in";
const lifetime = 8 * 3600;
const pageSize = 100;

// Keep the encrypted Moodle token in an HttpOnly cookie. A separate random
// browser key lets logout invalidate that cookie locally even when offline.
function seal(token, username, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(username));
  const data = cipher.update(JSON.stringify({ token, expires: Date.now() + lifetime * 1000 }));
  return Buffer.concat([iv, data, cipher.final(), cipher.getAuthTag()]).toString("base64url");
}

function unseal(cookie, username, key) {
  try {
    const data = Buffer.from(cookie, "base64url");
    const cipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
    cipher.setAAD(Buffer.from(username));
    cipher.setAuthTag(data.subarray(-16));
    const session = JSON.parse(Buffer.concat([cipher.update(data.subarray(12, -16)), cipher.final()]).toString());
    if (session.expires > Date.now()) return session.token;
  } catch {
    // Missing, expired, or belongs to a different student.
  }
  return null;
}

async function moodle(path, fields, signal) {
  const response = await fetch(site + path, {
    method: "POST", redirect: "error", signal, body: new URLSearchParams(fields),
  });
  if (!response.ok) throw new Error("LMS unavailable");
  return response.json();
}

function task(event) {
  if (!event.action || event.visible === 0 || event.action.itemcount === 0) return null;
  const title = String(event.activityname || event.name || "Course activity");
  const kind = /(?:^|[^a-z])a[ ._-]*l[ ._-]*m(?![a-z])/i.test(title) ? "ALM"
    : /(?:^|[^a-z])h[ ._-]*a(?![a-z])|home\s*assignment/i.test(title) ? "HA" : "Other";
  // Only expose direct activity links. Never forward a session key or edit URL.
  let url = site + "/my/";
  for (const raw of [event.url, event.action.url]) {
    if (!raw || !URL.canParse(raw, site)) continue;
    const link = new URL(raw, site);
    const id = link.searchParams.get("id");
    if (link.origin === site && /^\/mod\/[a-z0-9_]+\/view\.php$/.test(link.pathname) && /^\d+$/.test(id)) {
      url = site + link.pathname + "?id=" + id;
      break;
    }
  }
  const seconds = Number(event.timesort || (Number(event.timestart) + Number(event.timeduration || 0)));
  return {
    id: event.id, title, kind, url,
    course: event.course?.shortname || event.course?.fullname || "KL LMS",
    due: seconds > 0 && seconds < 1e11 ? seconds * 1000 : null,
    available: event.action.actionable !== false && event.action.actionable !== 0,
  };
}

function service(token, signal) {
  return (wsfunction, fields = {}) => moodle("/webservice/rest/server.php", {
    wstoken: token, moodlewsrestformat: "json", wsfunction, ...fields,
  }, signal);
}

function problem(data) {
  switch (data?.errorcode) {
    case "invalidtoken":
    case "invalidtimedtoken":
    case "sessionexpired": return "expired";
    case "accessexception":
    case "nopermissions":
    case "webservicefunctionnotallowed": return "permission";
    case "invalidparameter": return "parameters";
    default: return "timeline";
  }
}

// Moodle also exposes course activities independently of the dashboard timeline.
// Check the signed-in student's own attempts before counting anything as pending.
async function courseWork(call, signal, reason, scope) {
  const [assignments, quizzes] = await Promise.all([
    call("mod_assign_get_assignments").catch(() => null),
    call("mod_quiz_get_quizzes_by_courses").catch(() => null),
  ]);
  const sources = [assignments, quizzes];
  if (sources.some(data => problem(data) === "expired")) return { error: "expired" };
  const courses = assignments?.courses;
  const tests = quizzes?.quizzes;
  if (!Array.isArray(courses) && !Array.isArray(tests)) {
    if (sources.every(data => !data)) return { error: "network" };
    return { error: sources.some(data => problem(data) === "permission") ? "permission" : reason };
  }
  let partial = !Array.isArray(courses) || !Array.isArray(tests) || sources.some(data => data?.warnings?.length);
  const names = new Map((courses || []).map(course => [String(course.id), course]));
  // Quizzes may return only a course ID, including for courses without assignments.
  if ((tests || []).some(q => !names.has(String(q.course)))) {
    const enrolled = await scope.enrolled();
    for (const [id, course] of enrolled) if (!names.has(id)) names.set(id, course);
  }
  const activities = [];
  const now = Date.now() / 1000;
  for (const course of courses || []) {
    if (!scope.includes(course)) continue;
    for (const a of course.assignments || []) {
      if (a.visible === 0) continue;
      activities.push({ mod: "assign", id: a.id, cmid: a.cmid, course, name: a.name,
        due: a.duedate, opens: a.allowsubmissionsfromdate, closes: a.cutoffdate });
    }
  }
  for (const q of tests || []) {
    if (q.visible === 0 || (q.timeclose && q.timeclose < now)) continue;
    const course = names.get(String(q.course));
    if (!scope.includes(course)) continue;
    activities.push({ mod: "quiz", id: q.id, cmid: q.coursemodule,
      course, name: q.name,
      due: q.timeclose, opens: q.timeopen });
  }
  const tasks = [];
  const unchecked = [];
  // Prioritize active deadlines. Limit simultaneous requests and leave time
  // to return the list even if a course's status endpoint is slow.
  activities.sort((a, b) => {
    const rank = item => !item.due ? Infinity : item.due < now ? 1e12 - item.due : item.due;
    return rank(a) - rank(b);
  });
  let expired = false;
  let index = 0;
  async function check() {
    while (index < activities.length && !expired) {
      const i = index++;
      const a = activities[i];
      const item = task({
        id: a.mod + "-" + a.id, name: a.name, course: a.course,
        action: { actionable: !(a.opens > now) && !(a.closes && a.closes < now) },
        timesort: a.due, url: "/mod/" + a.mod + "/view.php?id=" + a.cmid,
      });
      if (i >= 32 || signal.aborted) {
        unchecked.push(item);
        continue;
      }
      const quiz = a.mod === "quiz";
      const result = await (quiz
        ? call("mod_quiz_get_user_attempts", { quizid: a.id, status: "finished" })
        : call("mod_assign_get_submission_status", { assignid: a.id })
      ).catch(() => null);
      if (problem(result) === "expired") {
        expired = true;
        return;
      }
      if (!result || result.errorcode || result.warnings?.length ||
          (quiz ? !Array.isArray(result.attempts) : !result.lastattempt)) {
        unchecked.push(item);
        continue;
      }
      if (quiz) {
        if (result.attempts.some(attempt => attempt.state === "finished")) continue;
      } else {
        const last = result.lastattempt;
        if (last.submission?.status === "submitted" || last.teamsubmission?.status === "submitted" ||
            last.submissionsenabled === false || last.graded) continue;
        if (last.extensionduedate > 0) item.due = last.extensionduedate * 1000;
        if (last.cansubmit === false) item.available = false;
      }
      tasks.push(item);
    }
  }
  await Promise.all([check(), check(), check()]);
  if (expired) return { error: "expired" };
  return { tasks, unchecked, partial, source: "courses", missingAssignments: !Array.isArray(courses), missingQuizzes: !Array.isArray(tests) };
}

function periodScope(call, academicYear, semester) {
  let directory;
  return {
    unmatched: false,
    async enrolled() {
      if (directory) return directory;
      directory = new Map();
      const info = await call("core_webservice_get_site_info").catch(() => null);
      if (!info?.userid) return directory;
      const rows = await call("core_enrol_get_users_courses", { userid: info.userid }).catch(() => null);
      if (Array.isArray(rows)) for (const row of rows) directory.set(String(row.id), row);
      return directory;
    },
    includes(course) {
      const period = coursePeriod(course);
      if (!period) this.unmatched = true;
      return period?.academicYear === academicYear && period.semester === semester;
    },
  };
}

async function timeline(token, signal, call, scope) {
  const calendar = service(token, AbortSignal.any([signal, AbortSignal.timeout(4500)]));
  const tasks = new Map();
  let after = 0;
  let partial = false;
  for (let page = 0; page < 20; page++) {
    const data = await calendar("core_calendar_get_action_events_by_timesort", {
      timesortfrom: 0, aftereventid: after, limitnum: pageSize,
    }).catch(() => null);
    if (problem(data) === "expired") return { error: "expired" };
    if (!Array.isArray(data?.events)) {
      if (tasks.size) return { tasks: [...tasks.values()], partial: true };
      return courseWork(call, signal, problem(data), scope);
    }
    for (const event of data.events) {
      if (!event.action) continue;
      let course = event.course;
      const id = course?.id || event.courseid;
      if (id && !coursePeriod(course)) course = (await scope.enrolled()).get(String(id)) || course;
      if (!scope.includes(course)) continue;
      const item = task({ ...event, course });
      if (item) tasks.set(item.id, item);
    }
    if (data.warnings?.length) partial = true;
    if (data.events.length < pageSize) return { tasks: [...tasks.values()], partial };
    const next = data.events.at(-1).id;
    if (!next || next === after) break;
    after = next;
  }
  return { tasks: [...tasks.values()], partial: true };
}

async function parseBody(req) {
  if (req.body) return typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 4096) throw new Error("Invalid body");
  }
  return JSON.parse(raw);
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Type", "application/json");
  const send = (status, data) => {
    res.statusCode = status;
    res.end(JSON.stringify(data));
  };
  if (req.method !== "POST" || req.headers["x-kl-lms"] !== "1" ||
      !req.headers["content-type"]?.startsWith("application/json") ||
      !URL.canParse(req.headers.origin) || new URL(req.headers.origin).host !== req.headers.host ||
      (new URL(req.headers.origin).protocol !== "https:" && !/^localhost(:\d+)?$|^127\.0\.0\.1(:\d+)?$/.test(req.headers.host))) {
    return send(403, { error: "forbidden" });
  }
  const setSession = value => res.setHeader("Set-Cookie",
    `kl_lms=${value}; Path=/api/lms; HttpOnly; Secure; SameSite=Strict; Max-Age=${value ? lifetime : 0}`);
  const body = await parseBody(req).catch(() => null);
  if (body?.action === "disconnect") {
    setSession("");
    return send(200, { ok: true });
  }
  const { action, username, password } = body || {};
  if (typeof username !== "string" || !/^[\w.@-]{1,100}$/.test(username)) return send(400, { error: "invalid" });
  try {
    const signal = AbortSignal.timeout(12000);
    if (action === "connect" && typeof password === "string" && password && password.length <= 512) {
      const data = await moodle("/login/token.php", { username, password, service: "moodle_mobile_app" }, signal);
      if (!data.token) return send(401, { error: data.errorcode === "invalidlogin" ? "login" : "unavailable" });
      const key = randomBytes(32);
      setSession(seal(data.token, username, key));
      return send(200, { key: key.toString("base64url") });
    }
    if (action !== "tasks") return send(400, { error: "invalid" });
    const { academicYear, semester } = body;
    if (!validPeriod(academicYear, semester)) return send(400, { error: "period" });
    const cookie = req.headers.cookie?.match(/(?:^|;\s*)kl_lms=([\w-]+)/)?.[1];
    const token = unseal(cookie, username, Buffer.from(String(body.key), "base64url"));
    if (!token) return send(401, { error: "expired" });
    const call = service(token, signal);
    const scope = periodScope(call, academicYear, semester);
    const result = await timeline(token, signal, call, scope);
    if (result.error) return send(result.error === "expired" ? 401 : 503, result);
    return send(200, { ...result, academicYear, semester, unmatched: scope.unmatched });
  } catch {
    return send(502, { error: "network" });
  }
}
