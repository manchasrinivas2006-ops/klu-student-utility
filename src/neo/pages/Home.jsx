import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import NeoShell from "../Shell.jsx";
import AnnouncementBanner from "../components/AnnouncementBanner.jsx";
import SmartStrip from "../components/SmartStrip.jsx";
import TimetableChangesModal from "../components/TimetableChangesModal.jsx";
import axios from "axios";
import { getFormData, API_CONFIG } from "../../config/api";
import { academicReport } from "../student-space/academicReport";
import { useAssessments } from "../student-space/useAssessments";
import { assessmentRows, summarizeInternals, formatNumber, formatInternalTotal } from "../student-space/calculations.mjs";
import { useNowTick } from "../../hooks/useNowTick";
import { useTimetable } from "../../hooks/useTimetable";
import { getDayState, formatMeta, getTimeFormat } from "../../utils/schedule";
import { formatTimeStr } from "../../utils/slotTimes";
import { getCredentials, handleSessionRefresh } from "../../../utils/storage.js";

function cachedAttendance() {
  try {
    const rows = JSON.parse(localStorage.getItem("cached_attendance"));
    return Array.isArray(rows) ? rows : [];
  } catch { return []; }
}
export default function Home() {
  const { timetable, autoSyncing, changes, clearChanges, refresh } = useTimetable("home_page");
  const assessments = useAssessments();
  const [records, setRecords] = useState(cachedAttendance);
  const [attendanceVersion, setAttendanceVersion] = useState(0);
  useEffect(() => {
    const creds = getCredentials();
    if (!creds || !API_CONFIG.ATTENDANCE_URL) return;
    const controller = new AbortController();
    const form = getFormData(creds.username, creds.password, "", localStorage.getItem("semester") || "odd", localStorage.getItem("academicYear") || "2026-27");
    axios.post(API_CONFIG.ATTENDANCE_URL, form, {signal: controller.signal}).then(({data}) => {
      if (!controller.signal.aborted && data.success && Array.isArray(data.attendance)) {
        handleSessionRefresh(data); setRecords(data.attendance);
        localStorage.setItem("cached_attendance", JSON.stringify(data.attendance));
        localStorage.setItem("cached_attendance_time", new Date().toISOString());
      }
    }).catch(() => {});
    return () => controller.abort();
  }, [attendanceVersion]);
  const tick = useNowTick();
  const day = useMemo(() => getDayState(timetable), [timetable, tick]);
  const next = day.current || day.next || day.ahead?.blocks[0];
  const [error, setError] = useState("");
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning." : hour < 17 ? "Good afternoon." : "Good evening.";
  const target = localStorage.getItem("attendanceTargetPercentage") || "85";
  const {summary} = academicReport(records, target);
  const attendance = summary.overall?.percentage ? formatNumber(summary.overall.percentage) : null;
  const time = value => formatTimeStr(value, getTimeFormat());
  const totals = assessments.courses.map(course => summarizeInternals(assessmentRows(course), course.plan));
  const available = assessments.count != null && !assessments.loading && !assessments.error;
  const count = key => available ? totals.reduce((sum, total) => sum + total[key], 0) : null;
  const metrics = [
    ["Registered courses", assessments.count, "Returned by ERP"], ["Finalized", count("postedCount"), "Official assessments"],
    ["Provisional", count("provisionalCount"), "Calculated, not final"], ["Pending", count("pendingCount"), "Awaiting marks"],
    ["Below target", attendance ? summary.below.length : null, target + "% attendance goal"],
  ];
  const term = [localStorage.getItem("academicYear"), localStorage.getItem("semester")].filter(Boolean).join(" · ");
  async function reload() {
    setError("");
    assessments.refresh();
    setAttendanceVersion(v => v + 1);
    try { await refresh(); } catch (err) { setError(err.message || "Could not refresh timetable."); }
  }
  return <NeoShell onRefresh={reload} autoSyncing={autoSyncing}>
    <div className="today-page">
    {error && <p role="alert" className="dashboard-error">{error}</p>}
    <AnnouncementBanner/>
    <div className="workspace-internals-link"><Link to="/internals">Internals ↗</Link></div>
    <div className="welcome-row"><div><p className="eyebrow">{now.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})}</p><h2>{greeting}</h2><p className="subtle">Here’s what’s happening in your student life.</p></div>
      <div className="welcome-meta"><span className="term-chip">{term || "Academic period not selected"}</span><span className="live-pill"><span/>{getCredentials() ? "Signed in" : "Guest workspace"}</span></div></div>
    <div className="today-grid">
      <section className="hero-card bento-upcoming"><div className="hero-copy"><span className="hero-kicker"><span className="hero-kicker-dot"/>{day.current ? "IN CLASS NOW" : "YOUR NEXT CLASS"}</span>
      <h3>{next?.title || (autoSyncing ? "Finding your classes…" : "No classes listed")}</h3>
      <p className="hero-course-meta">{next ? [!day.current && !day.next && day.ahead?.label, time(next.start) + " – " + time(next.end), formatMeta(next)].filter(Boolean).join(" · ") : "Your weekly timetable will appear here."}</p>
      <Link className="hero-link" to="/timetable">Open timetable ↗</Link></div><span className="upcoming-shape" aria-hidden="true"/></section>
      <section className="bento-attendance"><div className="bento-card-heading"><span className="module-kicker">Stay on track</span><Link className="text-button" to="/attendance">Details ↗</Link></div>
      <div className="attendance-overview"><div className="attendance-ring" style={{"--attendance-progress": (attendance || 0) + "%"}}><span>{attendance == null ? "—" : attendance + "%"}</span></div>
      <div><h3>Weighted attendance</h3><p>{attendance == null ? "Estimate unavailable" : summary.comparable + " of " + summary.courses.length + " courses included"}</p><span className="target-tag">{localStorage.getItem("attendanceTargetPercentage") || 85}% target</span></div></div>
      <div className="attendance-foot">{attendance ? summary.below.length + " courses below target" : "Based on available weighted records"}</div></section>
      <section className="today-schedule bento-timeline"><div className="bento-section-heading"><div><span className="module-kicker">Your day</span><h3>{now.toLocaleDateString("en-US",{weekday:"long"})} schedule</h3></div><Link className="text-button" to="/timetable">Week ↗</Link></div>
      {day.blocks.length ? day.blocks.map(b=><div className="ws-class" key={b.startSlot}><time>{time(b.start)}</time><div><strong>{b.title}</strong><small>{formatMeta(b)}</small></div></div>) : <p className="empty-copy">No classes scheduled for today.</p>}</section>
      <section className="bento-statistics"><span className="module-kicker">Academic snapshot</span><h3>At a glance</h3>{assessments.at && <small>Updated {new Date(assessments.at).toLocaleString("en-IN")}</small>}<div className="ws-metrics">{metrics.map(([label,value,detail])=><div key={label}><small>{label}</small><strong>{value ?? "—"}</strong><small>{detail}</small></div>)}</div></section>
      <section className="dashboard-panel bento-internals"><div className="panel-heading"><div><span className="module-kicker">Course performance</span><h3>Internals</h3></div><Link className="text-button" to="/internals">All courses ↗</Link></div>
        {assessments.loading && <p role="status">Loading assessments…</p>}{assessments.error && <p>{assessments.error}</p>}
        <ul className="overview-list">{assessments.courses.slice(0,4).map((course,i)=><li key={course.code}><span><strong>{course.code}</strong><small>{course.name}</small></span><span>{formatInternalTotal(totals[i])}</span></li>)}</ul>
      </section>
      <section className="dashboard-panel bento-alerts"><div className="panel-heading"><div><span className="module-kicker">Attendance check</span><h3>Keep an eye on these</h3></div><Link className="text-button" to="/attendance">Plan ↗</Link></div>
        <ul className="overview-list">{summary.below.map(course=><li key={course.code}><span>{course.name || course.code}</span><strong>{formatNumber(course.stats.percentage)}%</strong></li>)}</ul>
        {!summary.below.length && <p>{attendance ? "No courses below target." : "Attendance records unavailable."}</p>}
      </section>
    </div><SmartStrip state={day}/><TimetableChangesModal changes={changes} onClose={clearChanges}/>
    </div>
  </NeoShell>;
}
