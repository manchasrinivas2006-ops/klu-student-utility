import { formatTimeStr } from "./slotTimes";

const readJson = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    return value ?? fallback;
  } catch {
    return fallback;
  }
};

const dayWord = (offset) => (offset === 0 ? "today" : offset === 1 ? "tomorrow" : `in ${offset} days`);

/**
 * @returns {Array<{id, icon, tone, title, text}>} at most `limit` lines, most useful first.
 *   icon: exam | day | done
 *   tone: good | warn | info
 */
export function buildInsights(state, { now = new Date(), limit = 3 } = {}) {
  const format = localStorage.getItem("time_format") || "12";
  const seating = readJson("seatingPlan", []);
  const lines = [];
  const add = (priority, line) => lines.push({ priority, ...line });

  const { blocks, ahead } = state;
  const hhmm = (time) => formatTimeStr(time, format);

  // ── exams that are close ──
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  seating
    .map((exam) => {
      const date = new Date(exam.date);
      date.setHours(0, 0, 0, 0);
      return { exam, offset: Math.round((date.getTime() - startOfToday) / 86400000) };
    })
    .filter(({ offset }) => offset >= 0 && offset <= 3)
    .sort((a, b) => a.offset - b.offset)
    .slice(0, 1)
    .forEach(({ exam, offset }) => {
      const room = exam.room_no ? ` in room ${exam.room_no}` : "";
      add(offset === 0 ? 100 : 55, {
        id: "exam",
        icon: "exam",
        tone: offset <= 1 ? "warn" : "info",
        title: `Exam ${dayWord(offset)}`,
        text: `${exam.course_code}${room}${exam.time_slot ? ` · slot ${exam.time_slot}` : ""}`,
      });
    });

  // ── the shape of the day ──
  if (blocks.length > 0) {
    const left = blocks.filter((b) => b.status !== "done");
    if (left.length === 0) {
      if (ahead) {
        add(58, {
          id: "done",
          icon: "done",
          tone: "good",
          title: "That's a wrap for today",
          text: `${ahead.label} starts at ${hhmm(ahead.blocks[0].start)} with ${ahead.blocks.length} ${ahead.blocks.length === 1 ? "class" : "classes"}.`,
        });
      } else {
        add(58, { id: "done", icon: "done", tone: "good", title: "That's a wrap for today", text: "No more classes scheduled." });
      }
    } else {
      const classMinutes = blocks.reduce((sum, b) => sum + (b.endMin - b.startMin), 0);
      const lastEnd = blocks[blocks.length - 1];
      const dayText = `${blocks.length - left.length} of ${blocks.length} done · finishes at ${hhmm(lastEnd.end)}`;
      if (blocks.length >= 5 || classMinutes >= 300) {
        // a full day needs no comment
      } else if (blocks.length <= 2) {
        add(48, { id: "day", icon: "day", tone: "good", title: "Light day", text: dayText });
      } else {
        add(45, { id: "day", icon: "day", tone: "info", title: dayText, text: "" });
      }
    }
  }

  // ── quiet days: say what is next ──
  if (blocks.length === 0 && ahead) {
    add(52, {
      id: "done",
      icon: "done",
      tone: "good",
      title: "No classes today",
      text: `${ahead.label} starts at ${hhmm(ahead.blocks[0].start)} with ${ahead.blocks.length} ${ahead.blocks.length === 1 ? "class" : "classes"}.`,
    });
  }

  // keep each kind once, best first
  const seen = new Set();
  return lines
    .sort((a, b) => b.priority - a.priority)
    .filter((line) => (seen.has(line.id) ? false : seen.add(line.id)))
    .slice(0, limit)
    .map(({ priority: _priority, ...line }) => line); // eslint-disable-line no-unused-vars
}
