import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FiClock, FiCalendar, FiBookOpen, FiBarChart2, FiUser, FiSliders, FiSearch, FiSun, FiMoon, FiLogOut } from "react-icons/fi";
import KeyboardLayer from "./components/KeyboardLayer.jsx";
import { getCurrentAcademicYearOptions } from "../config/api.js";
import { getCredentials } from "../../utils/storage.js";
import { syncTimetable } from "../../utils/syncTimetable.js";
import { AcademicPeriod, semesters } from "./student-space/academicPeriod";
import "./workspace.css";

const links = [
  ["/home", "Today", FiClock], ["/timetable", "Weekly timetable", FiCalendar],
  ["/internals", "Internals", FiBookOpen], ["/attendance", "Attendance", FiBarChart2],
  ["/profile", "Profile", FiUser], ["/settings", "Settings", FiSliders],
];
const search = () => window.dispatchEvent(new Event("kbd_palette"));

export default function Workspace({ children, onRefresh, busy, onBack }) {
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const me = getCredentials();
  const friend = state?.friendCredentials;
  const [light, setLight] = useState(() => localStorage.getItem("studentSpaceAppearance") === "light");
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("stSidebar") === "collapsed");
  const options = getCurrentAcademicYearOptions();
  const appliedYear = friend?.academicYear || localStorage.getItem("academicYear") || options.at(-1);
  const appliedSem = friend?.semester || localStorage.getItem("semester") || "odd";
  const [year, setYear] = useState(appliedYear);
  const [sem, setSem] = useState(appliedSem);
  const [target, setTarget] = useState(() => localStorage.getItem("attendanceTargetPercentage") || "85");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const selected = links.find(([url]) => url === pathname);
  const title = selected?.[1] || pathname.split("/")[1];
  const changeTerm = year !== appliedYear || sem !== appliedSem;
  async function load(event) {
    event.preventDefault();
    if (!me) { navigate("/"); return; }
    if (!changeTerm && onRefresh) { await onRefresh(); return; }
    setSaving(true);
    setError("");
    try {
      await syncTimetable(null, { semester: sem, academicYear: year });
      if (changeTerm) {
        localStorage.setItem("semester", sem);
        localStorage.setItem("academicYear", year);
        for (const key of ["cached_attendance", "cached_attendance_time", "seatingPlan"]) localStorage.removeItem(key);
      }
      localStorage.setItem("timetable_last_sync", new Date().toDateString());
      window.location.reload();
    } catch (err) { setError(err.message || "Could not refresh records."); }
    finally { setSaving(false); }
  }
  function toggleLight() {
    localStorage.setItem("studentSpaceAppearance", light ? "dark" : "light");
    setLight(!light);
  }
  const navItems = (mobile = false) => links.map(([url, label, Icon]) => <button key={url} type="button" aria-label={label} aria-current={pathname === url ? "page" : undefined} onClick={() => navigate(url)}>{React.createElement(Icon, { size: 18 })}<span>{mobile && url === '/timetable' ? 'Week' : label}</span></button>);
  return <div className={["dashboard", pathname === "/home" && "today-workspace", pathname === "/internals" && "printing-internals", light && "light", collapsed && "sidebar-collapsed"].filter(Boolean).join(" ")}>
    <KeyboardLayer/>
    <aside className="dashboard-sidebar">
      <button className="dashboard-brand" onClick={() => navigate("/home")}><span className="brand-mark">KL</span><span className="brand-word">KL ST<small>STUDENT SPACE</small></span></button>
      <button className="sidebar-collapse" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => {localStorage.setItem("stSidebar", collapsed ? "expanded" : "collapsed"); setCollapsed(!collapsed);}}>{collapsed ? "›" : "‹"}</button>
      <p className="nav-section-label">Workspace</p><nav aria-label="Workspace">{navItems()}</nav>
      <div className="sidebar-bottom">
        <button className="shortcut-button" onClick={search}><FiSearch/> Search <kbd>Ctrl K</kbd></button>
        <button className="theme-row" onClick={toggleLight}>{light ? <FiMoon/> : <FiSun/>}{light ? "Dark mode" : "Light mode"}<span className="theme-switch"/></button>
        <div className="connection-row"><span/>{me ? "Signed in" : "Guest"}<button className="logout-button" onClick={() => navigate(me ? "/profile?open=logout" : "/")}><FiLogOut/>{me ? "Sign out" : "Sign in"}</button></div>
      </div>
    </aside>
    <nav className="mobile-navigation" aria-label="Workspace">{navItems(true).slice(0,4)}<button onClick={search}><FiSearch/><span>Search</span></button>{navItems(true)[5]}</nav>
    <div className="dashboard-main">
      <header className="dashboard-header"><div><p className="term-label">{pathname === "/home" ? "Today" : appliedYear + " · " + semesters[appliedSem]}</p>
      {pathname !== "/home" && <h1>{!selected && <button onClick={onBack} aria-label="Back">‹ </button>}{title}</h1>}</div>
      <div className="header-actions"><button className="header-search secondary" onClick={search}><FiSearch/> Search <kbd>Ctrl K</kbd></button><Link to="/profile" className="header-avatar" aria-label="Profile"><FiUser /></Link></div></header>
      {!friend && <form className="period-form" aria-label="Academic period" onSubmit={load}><span className="period-caption">Academic period</span>
      <label><select aria-label="Academic year" value={year} disabled={busy || saving} onChange={e=>setYear(e.target.value)}>{[...new Set([...options,appliedYear])].map(y=><option key={y}>{y}</option>)}</select></label>
      <label><select aria-label="Semester" value={sem} disabled={busy || saving} onChange={e=>setSem(e.target.value)}>{Object.entries(semesters).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <button className="period-submit" disabled={busy || saving}>
        {busy || saving ? "Refreshing…" : <>{changeTerm || !me ? "Load" : "Refresh"}<span className="period-extra">records ↗</span></>}
      </button></form>}
      {friend && onRefresh && <button className="secondary" disabled={busy} onClick={onRefresh}>Refresh records</button>}
      {error && <p role="alert" className="dashboard-error">{error}</p>}
      {pathname === "/settings" && <section className="settings-card"><div className="page-intro"><p className="eyebrow">MAKE IT YOURS</p><h2>Settings</h2><p className="subtle">A few small things to make this space feel right.</p></div>
        <div className="setting-row"><div><strong>Appearance</strong><p>Choose the look that works for you.</p></div><button className="secondary" onClick={toggleLight}>Switch to {light ? "dark" : "light"}</button></div>
        <div className="setting-row"><div><strong>Attendance goal</strong><p>Used for course alerts and attendance planning.</p></div><label className="setting-target">Target <span><input aria-label="Attendance target percentage" type="number" min="0.01" max="100" step="any" value={target} onChange={e=>{setTarget(e.target.value); if(e.target.value && e.target.validity.valid) localStorage.setItem("attendanceTargetPercentage", e.target.value);}} onBlur={()=>setTarget(localStorage.getItem("attendanceTargetPercentage") || "85")}/>%</span></label></div>
        <p className="settings-footnote">Your attendance goal and appearance are saved on this device.</p></section>}
      <AcademicPeriod.Provider value={{ academicYear: appliedYear, semester: appliedSem }}>
        {children}
      </AcademicPeriod.Provider>
    </div>
  </div>;
}
