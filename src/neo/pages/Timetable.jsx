import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiShare2 } from "react-icons/fi";
import NeoShell from "../Shell.jsx";
import TimetableChangesModal from "../components/TimetableChangesModal.jsx";
import SubjectNameSheet from "../components/SubjectNameSheet.jsx";
import GapRooms from "../components/GapRooms.jsx";
import { ClassProgressBar } from "../components/ClassTimer.jsx";
import Toast from "../../components/Toast.jsx";
import GuestAuthModal from "../../components/GuestAuthModal.jsx";

import { getCredentials } from "../../../utils/storage.js";
import { trackEvent } from "../../utils/analytics";
import { getSlotTimes, getMaxSlots, formatTimeStr } from "../../utils/slotTimes";
import { roomsEnabled, roomSlots } from "../../utils/rooms";
import { useNowTick } from "../../hooks/useNowTick";
import { useTimetable } from "../../hooks/useTimetable";
import { shareTimetableImage } from "../utils/exportTimetable";
import {
  DAYS,
  DAY_ORDER,
  DAY_NAMES,
  getDayBlocks,
  parseClass,
  getDayState,
  getInitialDay,
  dateInThisWeek,
  subjectHue,
  formatMeta,
  formatSlots,
  formatDuration,
  getTimeFormat,
} from "../../utils/schedule";

const MIN_GAP_SHOWN = 20; // minutes — shorter gaps are just the walk between rooms

export default function NeoTimetable() {
  const { timetable, autoSyncing, changes, clearChanges, refresh, reload } = useTimetable("timetable_page");
  const nowTick = useNowTick();
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  const [exporting, setExporting] = useState(false);
  const [showTableView, setShowTableView] = useState(false);
  const [showGuestModal, setShowGuestModal] = useState(() => !getCredentials());
  const [activeDay, setActiveDay] = useState(() => getInitialDay(timetable));
  const [renaming, setRenaming] = useState(null); // course code being given a short name
  const [nameVersion, setNameVersion] = useState(0); // bumped after a rename so titles are rebuilt

  const format = getTimeFormat();
  const days = DAY_ORDER.filter((day) => timetable[day]);
  const todayName = DAYS[new Date().getDay()];
  const isToday = activeDay === todayName;

  // laptop keys: arrows step through the days, T jumps back to today
  useEffect(() => {
    const onDay = (event) => {
      if (event.detail === "today") {
        if (days.includes(todayName)) setActiveDay(todayName);
        return;
      }
      const at = days.indexOf(activeDay);
      const next = event.detail === "next" ? at + 1 : at - 1;
      if (days[next]) setActiveDay(days[next]);
    };
    window.addEventListener("kbd_day", onDay);
    return () => window.removeEventListener("kbd_day", onDay);
  }, [days, activeDay, todayName]);

  useEffect(() => {
    const dayCount = Object.keys(timetable).length;
    trackEvent("timetable_page_viewed", {
      has_timetable: dayCount > 0,
      day_count: dayCount,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Today's blocks carry a live status; other days are plain.
  const blocks = useMemo(
    () => (isToday ? getDayState(timetable).blocks : getDayBlocks(timetable, activeDay)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [timetable, activeDay, isToday, nowTick, nameVersion]
  );

  const refreshTimetable = async () => {
    try {
      await refresh();
    } catch (error) {
      setToast({
        show: true,
        message: error.message || "Failed to sync timetable.",
        type: "error",
      });
      throw error;
    }
  };

  const exportAsImage = async () => {
    setExporting(true);
    try {
      await shareTimetableImage(timetable);
    } catch (error) {
      setToast({ show: true, message: error.message || "Export failed. Please try again.", type: "error" });
    } finally {
      setExporting(false);
    }
  };

  const freeRoomsOn = roomsEnabled();
  const slotTimes = getSlotTimes();
  const maxSlots = getMaxSlots();

  return (
    <NeoShell onRefresh={refreshTimetable} autoSyncing={autoSyncing}>
      <div className="timetable-toolbar">
        <span className="week-range">{dateInThisWeek("Mon").toLocaleDateString(undefined,{month:"short",day:"numeric"})} – {dateInThisWeek("Sun").toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})}</span>
        <div className="header-actions"><div className="segmented-control">
          <button aria-pressed={!showTableView} onClick={() => setShowTableView(false)}>Day view</button>
          <button aria-pressed={showTableView} onClick={() => setShowTableView(true)}>Week view</button>
        </div>{days.length > 0 && <button className="secondary" onClick={exportAsImage} disabled={exporting} aria-label="Share timetable"><FiShare2/></button>}</div>
      </div>
      {!showTableView && <div className="day-selector" aria-label="Day">
        {DAY_ORDER.map(day => <button key={day} aria-pressed={activeDay === day}
          className={["day-chip", activeDay === day && "is-selected", todayName === day && "is-today"].filter(Boolean).join(" ")}
          onClick={() => setActiveDay(day)}><span>{day}</span><strong>{dateInThisWeek(day).getDate()}</strong></button>)}
      </div>}

      {days.length === 0 ? (
        !getCredentials() ? (
          <div className="np-empty">
            <h2 className="np-empty__title">See your week</h2>
            <p className="np-empty__text">Log in with your KL ERP account to load your timetable.</p>
            <button type="button" className="np-btn" onClick={() => setShowGuestModal(true)}>Log in</button>
          </div>
        ) : (
          <div className="np-empty">
            <h2 className="np-empty__title">No timetable loaded</h2>
            <p className="np-empty__text">Sign in again or hit sync to pull it from ERP.</p>
          </div>
        )
      ) : !showTableView && (
        <>

          {blocks.length === 0 ? (
            <div className="np-empty">
              <h2 className="np-empty__title">Nothing on {DAY_NAMES[activeDay]}</h2>
              <p className="np-empty__text">A full day off. Use it well.</p>
            </div>
          ) : (
            <>
              <p className="np-daysum">
                <b>{isToday ? "Today" : DAY_NAMES[activeDay]}</b> · {blocks.length}{" "}
                {blocks.length === 1 ? "class" : "classes"} ·{" "}
                {formatTimeStr(blocks[0].start, format)} – {formatTimeStr(blocks[blocks.length - 1].end, format)}
              </p>

              <div className="np-timeline">
                {blocks.map((block, index) => {
                  const gap = index > 0 ? block.startMin - blocks[index - 1].endMin : 0;
                  const meta = [formatMeta(block, { withSection: true }), formatSlots(block)]
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <React.Fragment key={block.startSlot}>
                      {gap >= MIN_GAP_SHOWN &&
                        (freeRoomsOn && block.startSlot - 1 >= blocks[index - 1].endSlot + 1 && block.startSlot - 1 <= roomSlots() ? (
                          <GapRooms
                            day={activeDay}
                            from={blocks[index - 1].endSlot + 1}
                            to={block.startSlot - 1}
                            minutes={gap}
                            classRooms={[blocks[index - 1].room, block.room].filter(Boolean)}
                          />
                        ) : (
                          <div className="np-gap">{formatDuration(gap)} free</div>
                        ))}
                      <div
                        className={`np-slot${block.status === "live" ? " is-live" : ""}${block.status === "done" ? " is-done" : ""}`}
                        style={{ "--hue": subjectHue(block.code), cursor: "pointer" }}
                        role="button"
                        tabIndex={0}
                        aria-label={`Rename ${block.title}`}
                        onClick={() => setRenaming(block.code)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setRenaming(block.code);
                          }
                        }}
                      >
                        <div className="np-slot__time">
                          {formatTimeStr(block.start, format)}
                          <small>{formatTimeStr(block.end, format)}</small>
                        </div>
                        <span className="np-slot__bar" aria-hidden="true" />
                        <div className="np-slot__body">
                          <div className="np-slot__name">{block.title}</div>
                          <div className="np-slot__meta">{meta}</div>
                        </div>
                        {block.status === "live" && (
                          <>
                            <span className="np-slot__live">Now</span>
                            <ClassProgressBar startTimeMs={block.startTimeMs} endTimeMs={block.endTimeMs} />
                          </>
                        )}
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>

              <p className="np-note" style={{ marginTop: 16, textAlign: "center" }}>
                Tap a class to give it a short name.{" "}
                <Link to="/subjects" style={{ color: "var(--np-soft)", textDecoration: "underline" }}>All courses</Link>
              </p>
            </>
          )}
        </>
      )}

      <SubjectNameSheet code={renaming} onClose={() => setRenaming(null)} onSaved={() => setNameVersion((v) => v + 1)} />

      {/* whole week at a glance */}
      {showTableView && days.length > 0 && (
        <div className="np-grid-wrap">
          <table className="np-grid">
            <thead>
              <tr>
                <th>Time</th>
                {DAY_ORDER.map((day) => (
                  <th key={day} className={day === todayName ? "is-today" : undefined}>{day}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: maxSlots }, (_, idx) => idx + 1).map((slot) => (
                <tr key={slot}>
                  <td className="np-grid__time">
                    {formatTimeStr(slotTimes[slot]?.start, format)}
                    <small>{formatTimeStr(slotTimes[slot]?.end, format)} · Slot {slot}</small>
                  </td>
                  {DAY_ORDER.map((day) => {
                    const classInfo = timetable[day]?.[slot.toString()];
                    const isClass = classInfo && classInfo !== "-";
                    const info = isClass ? parseClass(classInfo) : null;
                    return (
                      <td
                        key={day}
                        className={`${isClass ? "is-class" : ""}${day === todayName ? " is-today" : ""}`}
                      >
                        {info ? (
                          <>
                            {info.title}
                            <small>{formatMeta(info)}</small>
                          </>
                        ) : "—"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <GuestAuthModal
        isOpen={showGuestModal}
        onClose={() => setShowGuestModal(false)}
        pageType="timetable"
        onSuccess={async () => {
          setShowGuestModal(false);
          reload();
        }}
      />

      <TimetableChangesModal changes={changes} onClose={clearChanges} />

      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.show}
        onClose={() => setToast((prev) => ({ ...prev, show: false }))}
      />
    </NeoShell>
  );
}
