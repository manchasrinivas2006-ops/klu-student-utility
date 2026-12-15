export const storageKey = "kl_lms_session";
const messages = {
  login: "KL LMS rejected the login. Check your LMS password.",
  expired: "Your LMS connection expired. Sign in again to refresh deadlines.",
  unavailable: "KL LMS could not start a session. Check your LMS login or open LMS directly.",
  timeline: "KL LMS did not return a task list. Refresh or check your courses in LMS.",
  permission: "KL LMS denied access to activity data. Open LMS to check your courses.",
  parameters: "KL LMS rejected the task request. Open LMS to check your deadlines.",
  period: "Select an academic year and semester to load LMS work.",
  network: "Could not reach KL LMS. Try again or open the LMS website.",
};

async function request(fields, signal) {
  const response = await fetch("/api/lms", {
    method: "POST", redirect: "error", cache: "no-store", signal,
    headers: { "Content-Type": "application/json", "X-KL-LMS": "1" },
    body: JSON.stringify(fields),
    keepalive: fields.action === "disconnect",
  });
  const result = await response.json();
  if (!response.ok || result.error) throw new Error(result.error || "network");
  return result;
}

export function lmsMessage(code) {
  return messages[code] || messages.network;
}

export function sessionFor(username) {
  try {
    const session = JSON.parse(localStorage.getItem(storageKey));
    if (username && session?.username === username) return session.key;
  } catch {
    return null;
  }
}

export async function connectLms(username, password) {
  const { key } = await request({ action: "connect", username, password }, AbortSignal.timeout(15000));
  if (!key) throw new Error("network");
  localStorage.setItem(storageKey, JSON.stringify({ username, key }));
  return key;
}

export function disconnectLms() {
  sessionStorage.removeItem("lmsLoginError");
  if (!localStorage.getItem(storageKey)) return;
  localStorage.removeItem(storageKey);
  request({ action: "disconnect" }).catch(() => {});
}

export async function fetchTasks(username, key, academicYear, semester, signal) {
  const result = await request({ action: "tasks", username, key, academicYear, semester }, signal);
  if (!Array.isArray(result.tasks)) throw new Error("network");
  if (result.academicYear !== academicYear || result.semester !== semester) throw new Error("period");
  return result;
}

export function remaining(due, now) {
  if (!due) return "No due date";
  const minutes = Math.floor(Math.abs(due - now) / 60000);
  if (due === now) return "Due now";
  if (!minutes) return due < now ? "Just overdue" : "Under 1m left";
  const duration = minutes >= 1440 ? `${Math.floor(minutes / 1440)}d ${Math.floor(minutes / 60) % 24}h`
    : minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`;
  return due < now ? `${duration} overdue` : `${duration} left`;
}

export function orderTasks(tasks, now) {
  const rank = t => !t.due ? Infinity : Math.abs(t.due - now);
  return [...tasks].sort((a, b) => {
    const group = t => !t.due ? 2 : t.due < now ? 1 : 0;
    return group(a) - group(b) || rank(a) - rank(b);
  });
}
