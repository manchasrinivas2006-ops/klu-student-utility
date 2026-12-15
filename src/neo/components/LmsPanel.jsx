import React, { useContext, useEffect, useState } from "react";
import { AcademicPeriod, semesters } from "../student-space/academicPeriod";
import { connectLms, disconnectLms, fetchTasks, lmsMessage, orderTasks, remaining, sessionFor, storageKey } from "../student-space/lms";
import { useNowTick } from "../../hooks/useNowTick";
import { getCredentials } from "../../../utils/storage";
import "./lms.css";

const date = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric",
  hour: "numeric", minute: "2-digit", hour12: true,
});

function WorkList({ tasks, now }) {
  const [filter, setFilter] = useState("All");
  const [expanded, setExpanded] = useState(false);
  const matches = (task, name) => name === "All" || (name === "Overdue"
    ? task.due && task.due < now : task.kind === name);
  const list = orderTasks(tasks.filter(task => matches(task, filter)), now);

  return <>
    <div className="lms-filters" role="group" aria-label="Filter pending work">
      {["All", "HA", "ALM", "Other", "Overdue"].map(name =>
        <button key={name} aria-pressed={filter === name} onClick={() => { setFilter(name); setExpanded(false); }}>
          {name} · {tasks.filter(task => matches(task, name)).length}
        </button>)}
    </div>
    <ul className="lms-list">
      {list.slice(0, expanded ? list.length : 3).map(item => (
        <li key={item.id}>
          <span className="lms-kind">{item.kind}</span>
          <div>
            <a href={item.url} target="_blank" rel="noreferrer">{item.title} ↗</a>
            <small>{item.course}</small>
          </div>
          <div className="lms-time">
            <strong className={!item.due ? "" : item.due < now ? "late" : item.due - now < 86400000 ? "soon" : ""}>
              {remaining(item.due, now)}
            </strong>
            {item.due && <time dateTime={new Date(item.due).toISOString()}>Due {date.format(item.due)} IST</time>}
          </div>
        </li>
      ))}
    </ul>
    {!list.length && <p>No matching activities.</p>}
    {list.length > 3 && <button className="text-button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {expanded ? "Show less" : `Show all ${list.length} activities`}
    </button>}
  </>;
}

function ActivityDetails({ items, title, now }) {
  if (!items?.length) return null;
  return <details className="lms-unchecked">
    <summary>{title} · {items.length}</summary>
    <ul className="lms-list">
      {orderTasks(items, now).map(item => <li key={item.id}>
        <span className="lms-kind">{item.kind}</span>
        <div><a href={item.url} target="_blank" rel="noreferrer">{item.title} ↗</a><small>{item.course}</small></div>
        <div className="lms-time">{item.due ? <time dateTime={new Date(item.due).toISOString()}>Due {date.format(item.due)} IST</time> : "No due date"}</div>
      </li>)}
    </ul>
  </details>;
}

export default function LmsPanel(props) {
  const period = useContext(AcademicPeriod);
  if (!period) return null;
  return <PeriodPanel key={period.academicYear + period.semester} {...props} {...period} />;
}

function PeriodPanel({ username, refreshVersion, academicYear, semester }) {
  useNowTick();
  const now = Date.now();
  const period = academicYear + " · " + semesters[semester];
  const [key, setKey] = useState(() => sessionFor(username));
  const [error, setError] = useState(() => sessionStorage.getItem("lmsLoginError") || "");
  const [open, setOpen] = useState(Boolean(error));
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState(null);
  const [revision, setRevision] = useState(0);
  const pending = data?.tasks.filter(item => item.available) || [];
  const unavailable = data?.tasks.filter(item => !item.available) || [];

  useEffect(() => {
    function onStorage(event) {
      if (event.key !== null && event.key !== storageKey && event.key !== "erp_creds") return;
      const updated = getCredentials()?.username === username ? sessionFor(username) : null;
      if (key === updated) return;
      setKey(updated);
      setData(null);
      setError("");
      setBusy(false);
      setPassword("");
      setOpen(false);
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [username, key]);

  useEffect(() => {
    sessionStorage.removeItem("lmsLoginError");
    if (!key) return;
    let controller;
    let last = 0;
    async function sync() {
      if (controller || Date.now() - last < 60000) return;
      const current = new AbortController();
      controller = current;
      const timeout = setTimeout(() => current.abort("timeout"), 16000);
      setBusy(true);
      try {
        const result = await fetchTasks(username, key, academicYear, semester, current.signal);
        if (current.signal.aborted) return;
        setData({ ...result, at: Date.now() });
        setError("");
      } catch (err) {
        if (current.signal.aborted && current.signal.reason !== "timeout") return;
        if (err.message === "expired") {
          if (sessionFor(username) === key) disconnectLms();
          setData(null);
          setKey(null);
          setOpen(true);
        }
        setError(lmsMessage(err.message));
      } finally {
        clearTimeout(timeout);
        last = Date.now();
        controller = null;
        if (!current.signal.aborted || current.signal.reason === "timeout") setBusy(false);
      }
    }
    const onFocus = () => { if (!document.hidden) sync(); };
    const timer = setInterval(onFocus, 300000);
    document.addEventListener("visibilitychange", onFocus);
    sync();
    return () => {
      clearInterval(timer);
      controller?.abort();
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [username, key, revision, refreshVersion, academicYear, semester]);

  async function connect(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      setKey(await connectLms(username, password));
      setOpen(false);
    } catch (err) {
      setError(lmsMessage(err.message));
    } finally {
      setPassword("");
      setBusy(false);
    }
  }

  function disconnect() {
    disconnectLms();
    setKey(null);
    setData(null);
    setError("");
    setBusy(false);
    setOpen(false);
  }

  return <section className="dashboard-panel lms-panel" aria-label="KL LMS">
    <div className="panel-heading">
      <div>
        <div className="lms-heading"><span className="module-kicker">KL LMS</span><span className="lms-period">{period}</span></div>
        <h3>Pending work{data && ` · ${pending.length}`}</h3>
      </div>
      <div className="lms-actions">
        {key && <button className="text-button" disabled={busy} onClick={() => setRevision(n => n + 1)}>Refresh</button>}
        <a className="text-button" href="https://lms.kluniversity.in/my/" target="_blank" rel="noreferrer">Open LMS ↗</a>
      </div>
    </div>
    {error && <p role="alert">{error}{data && " Showing the previous update."}</p>}
    {!key && !open && <div className="lms-prompt">
      <p>See HA, ALM and other deadlines with time left to submit.</p>
      <button className="lms-connect" onClick={() => setOpen(true)}>Connect KL LMS</button>
    </div>}
    {!key && open && <form onSubmit={connect}>
      <p>Connect as {username}. This app forwards your LMS password to KL LMS once and saves the session for up to 8 hours.</p>
      <div className="lms-actions">
        <input type="password" aria-label="KL LMS password" placeholder="KL LMS password" autoComplete="off"
          required disabled={busy} value={password} onChange={e => setPassword(e.target.value)} />
        <button className="lms-connect" disabled={busy}>{busy ? "Connecting…" : "Connect"}</button>
        <button className="text-button" type="button" disabled={busy} onClick={() => { setOpen(false); setPassword(""); setError(""); }}>Cancel</button>
      </div>
    </form>}
    {key && busy && <p role="status">Checking {period}…</p>}
    {data && (pending.length ? <WorkList tasks={pending} now={now} /> :
      <p>No confirmed work open for submission in {period}.</p>)}
    {data?.partial && <p role="alert">{data.missingAssignments ? "Assignments could not be loaded." :
      data.missingQuizzes ? "Quizzes could not be loaded." : "Some activities could not be loaded."} Check LMS for remaining work.</p>}
    <ActivityDetails title="Currently unavailable" items={unavailable} now={now} />
    <ActivityDetails title="Check submission status in LMS" items={data?.unchecked} now={now} />
    {data?.unmatched && <small>Courses without a clear academic year and semester are hidden.</small>}
    {key && <div className="lms-meta">
      <small>{data && `Updated ${date.format(data.at)} IST · `}{data?.source === "courses" ? "Course activities" : data ? "LMS timeline" : "Connected to KL LMS"}</small>
      <button className="text-button" onClick={disconnect}>Disconnect</button>
    </div>}
  </section>;
}
