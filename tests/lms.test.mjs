import test from "node:test";
import assert from "node:assert/strict";
import handler from "../api/lms.js";
import { coursePeriod, validPeriod } from "../utils/lmsPeriod.js";
import { remaining, orderTasks } from "../src/neo/student-space/lms.js";

const headers = { host: "localhost:5173", origin: "http://localhost:5173", "content-type": "application/json", "x-kl-lms": "1" };
async function call(body, cookie, origin = headers.origin) {
  const res = {
    headers: {},
    setHeader(k, v) { this.headers[k] = v; },
    end(data) { this.data = JSON.parse(data); },
  };
  await handler({ method: "POST", headers: { ...headers, cookie, origin }, body }, res);
  return res;
}

const period = { academicYear: "2026-27", semester: "odd" };
test("KL course period labels accept alternate year formats and reject ambiguous courses", () => {
  assert.deepEqual(coursePeriod({ shortname: "CLOU-24CND3101 2026-2027 ODD SEMESTER" }), period);
  assert.deepEqual(coursePeriod({ shortname: "SPM_2026–27_Odd_Sem" }), period);
  assert.deepEqual(coursePeriod({ fullname: "HA 2026/27 Even" }), { ...period, semester: "even" });
  assert.deepEqual(coursePeriod({ shortname: "TECH-24IE3041 2025-2026 SUMMER TERM" }), { semester: "summer", academicYear: "2025-26" });
  assert.deepEqual(coursePeriod({ shortname: "2026-27 Term III" }), { ...period, semester: "term3" });
  for (const label of ["odd", "2026-27", "2026-27 odd even", "2025-26 2026-27 odd", "2026-28 odd", "Student bodies"]) {
    assert.equal(coursePeriod({ shortname: label }), null);
  }
  assert.equal(validPeriod("2026-27", "all"), false);
});
const login = { action: "connect", username: "student1", password: "test-password" };
const assignment = { id: 1, name: "CO1 HA-2", course: { shortname: "Math 2026-27 ODD SEM" },
  action: { actionable: true, itemcount: 1, url: "/mod/assign/view.php?id=21&sesskey=secret" }, timesort: 1800000000 };

test("Moodle timeline uses a bound session and filters non-task events across pages", async t => {
  let fetches = 0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    fetches++;
    const fields = Object.fromEntries(options.body);
    assert.equal(options.redirect, "error");
    if (url.endsWith("token.php")) {
      assert.equal(fields.password, login.password);
      return Response.json({ token: "private-test-token" });
    }
    assert.equal(fields.wstoken, "private-test-token");
    assert.equal(fields.password, undefined);
    assert.equal(fields.wsfunction, "core_calendar_get_action_events_by_timesort");
    if (fields.aftereventid === "0") {
      return Response.json({ events: [assignment, ...Array.from({ length: 99 }, (_, i) => ({ id: i + 2, action: null }))] });
    }
    assert.equal(fields.aftereventid, "100");
    return Response.json({ events: [
      assignment,
      { ...assignment, id: 105, course: { shortname: "Math 2025-26 Odd" } },
      { ...assignment, id: 106, course: { shortname: "Math 2026-27 Even" } },
      { ...assignment, id: 107, course: { shortname: "No semester" } },
      { id: 101, course: assignment.course, name: "CO-1 ALM(Quiz)", action: { actionable: false, url: "https://example.org/mod/quiz/view.php?id=3" },
        timestart: 1800000000, timeduration: 3600 },
      { id: 102, action: { itemcount: 0 } },
    ] });
  });
  const connected = await call(login);
  const cookie = connected.headers["Set-Cookie"];
  assert.match(cookie, /HttpOnly; Secure; SameSite=Strict/);
  assert.doesNotMatch(JSON.stringify(connected), /private-test-token|test-password/);
  const body = { action: "tasks", ...period, username: login.username, key: connected.data.key };
  assert.equal((await call({ ...body, username: "student2" }, cookie)).statusCode, 401);
  assert.equal((await call(body)).statusCode, 401);
  assert.equal((await call(body, cookie, "https://elsewhere.example")).statusCode, 403);
  const result = await call(body, cookie);
  assert.equal(result.headers["Cache-Control"], "private, no-store");
  assert.deepEqual(result.data.tasks.map(t => t.kind), ["HA", "ALM"]);
  assert.equal(result.data.unmatched, true);
  assert.equal(result.data.academicYear, period.academicYear);
  assert.equal(result.data.tasks[0].url, "https://lms.kluniversity.in/mod/assign/view.php?id=21");
  assert.equal(result.data.tasks[1].url, "https://lms.kluniversity.in/my/");
  assert.equal(result.data.tasks[1].due, 1800003600000);
  assert.equal(result.data.tasks[1].available, false);
  assert.match((await call({ action: "disconnect" }, cookie)).headers["Set-Cookie"], /Max-Age=0/);
  assert.equal(fetches, 3);
});

test("rejected login and disabled mobile access are not empty task lists", async t => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ errorcode: "invalidlogin" }));
  assert.deepEqual((await call(login)).data, { error: "login" });
  globalThis.fetch.mock.mockImplementation(async () => Response.json({ errorcode: "enablewsdescription" }));
  assert.deepEqual((await call(login)).data, { error: "unavailable" });
});

test("nearest deadlines first, overdue and unscheduled tasks remain visible", () => {
  const now = Date.UTC(2026, 11, 15);
  const due = [null, now - 120000, now + 7200000, now + 60000];
  assert.deepEqual(orderTasks(due.map(due => ({ due })), now).map(t => t.due), [due[3], due[2], due[1], null]);
  assert.equal(remaining(due[1], now), "2m overdue");
  assert.equal(remaining(due[2], now), "2h 0m left");
  assert.equal(remaining(now, now), "Due now");
  assert.equal(remaining(null, now), "No due date");
});

test("course fallback separates unconfirmed work and excludes submissions and finished attempts", async t => {
  const due = Math.floor(Date.now() / 1000) + 86400;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const { wsfunction, assignid, quizid } = Object.fromEntries(options.body);
    if (url.endsWith("/token.php")) return Response.json({ token: "demo" });
    switch (wsfunction) {
      case "core_calendar_get_action_events_by_timesort":
        return Response.json({ errorcode: "invalidparameter" });
      case "mod_assign_get_assignments":
        return Response.json({ courses: [{ id: 12, shortname: "Course 2026-2027 ODD SEMESTER", assignments:
          [1, 2, 3].map(id => ({ id, name: "HA " + id, cmid: id + 10, duedate: due })) }] });
      case "mod_quiz_get_quizzes_by_courses":
        return Response.json({ quizzes: [4, 5].map(id => ({ id, name: "ALM " + id, course: 12, coursemodule: id + 10, timeclose: due })) });
      case "mod_assign_get_submission_status":
        if (assignid === "3") return Response.json({ errorcode: "nopermissions" });
        return Response.json({ lastattempt: { submission: { status: assignid === "1" ? "draft" : "submitted" }, extensionduedate: due + 3600 } });
      case "mod_quiz_get_user_attempts":
        return Response.json({ attempts: quizid === "4" ? [] : [{ state: "finished" }] });
      default: throw new Error("Unexpected call");
    }
  });
  const session = await call(login);
  const result = await call({ action: "tasks", ...period, username: login.username, key: session.data.key }, session.headers["Set-Cookie"]);
  assert.equal(result.data.source, "courses");
  assert.deepEqual(result.data.tasks.map(item => item.title).sort(), ["ALM 4", "HA 1"]);
  assert.deepEqual(result.data.unchecked.map(item => item.title), ["HA 3"]);
  assert.equal(result.data.tasks.find(item => item.kind === "HA").due, (due + 3600) * 1000);
  assert.equal(result.data.tasks.find(item => item.kind === "ALM").url, "https://lms.kluniversity.in/mod/quiz/view.php?id=14");
});

test("expired sessions stop immediately and denied course access never appears as zero tasks", async t => {
  let code = "invalidtoken";
  const mock = t.mock.method(globalThis, "fetch", async url => Response.json(
    url.endsWith("/token.php") ? { token: "demo" } : { errorcode: code }));
  const session = await call(login);
  const tasks = () => call({ action: "tasks", ...period, username: login.username, key: session.data.key }, session.headers["Set-Cookie"]);
  assert.deepEqual((await tasks()).data, { error: "expired" });
  assert.equal(mock.mock.callCount(), 2);
  code = "accessexception";
  assert.deepEqual((await tasks()).data, { error: "permission" });
});

test("course fallback filters before status lookups and resolves quiz-only courses", async t => {
  const checked = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const { wsfunction, assignid, quizid } = Object.fromEntries(options.body);
    if (url.endsWith("token.php")) return Response.json({ token: "demo" });
    switch (wsfunction) {
      case "mod_assign_get_assignments":
        return Response.json({ courses: ["2025-26 Odd", "2026-27 Even", "2026-27 Odd", "Unlabelled"].map((shortname, i) =>
          ({ shortname, id: i + 1, assignments: [{ id: i + 1, cmid: 100 + i, name: "HA" }] })) });
      case "mod_quiz_get_quizzes_by_courses":
        return Response.json({ quizzes: [1, 2, 5].map(id => ({ id, course: id, coursemodule: id + 20, name: "ALM" })) });
      case "core_webservice_get_site_info": return Response.json({ userid: 99 });
      case "core_enrol_get_users_courses": return Response.json([{ id: 5, fullname: "Quiz only 2026-2027 Odd Sem" }]);
      case "mod_assign_get_submission_status":
        checked.push("a" + assignid);
        return Response.json({ errorcode: "nopermissions" });
      case "mod_quiz_get_user_attempts":
        checked.push("q" + quizid);
        return Response.json({ attempts: [] });
      default: return Response.json({ errorcode: "invalidparameter" });
    }
  });
  const session = await call(login);
  const request = selection => call({ action: "tasks", ...selection, username: login.username, key: session.data.key }, session.headers["Set-Cookie"]);
  assert.equal((await request({})).statusCode, 400);
  const odd = await request(period);
  assert.deepEqual(checked.sort(), ["a3", "q5"]);
  assert.deepEqual(odd.data.unchecked.map(t => t.id), ["assign-3"]);
  assert.deepEqual(odd.data.tasks.map(t => t.id), ["quiz-5"]);
  checked.length = 0;
  const even = await request({ ...period, semester: "even" });
  assert.deepEqual(checked.sort(), ["a2", "q2"]);
  assert.deepEqual(even.data.tasks.map(t => t.id), ["quiz-2"]);
});
