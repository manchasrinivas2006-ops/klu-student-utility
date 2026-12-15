import { readProfile } from "../../utils/profileCache";
import { disconnectLms } from "../student-space/lms";
import { loadInternals } from "../../utils/internals";
import { attendancePolicy } from "../student-space/attendance-policy.mjs";
import { policyLabel } from "../student-space/attendance-policy.mjs";
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  MdPerson,
  MdCalendarMonth,
  MdSchool,
  MdFactCheck,
  MdPeople,
  MdEventNote,
  MdLogout,
  MdPhotoCamera,
  MdExitToApp,
  MdMenuBook,
} from "react-icons/md";
import NeoShell, { NeoModal } from "../Shell.jsx";
import { NeoField, NeoSelect, NeoButton } from "../NeoKit.jsx";
import { SettingsGroup, SettingsRow } from "../components/Settings.jsx";
import {
  AVATARS,
  avatarUrl,
  getAvatarSeed,
  setAvatarSeed as storeAvatarSeed,
  setCustomAvatar,
  deviceImageSource,
  pinterestImageSource,
} from "../utils/avatar.js";
import AvatarCropper from "../components/AvatarCropper.jsx";
import Toast from "../../components/Toast.jsx";
import {
  clearCookies,
  clearCredentials,
  getCredentials,
  saveCredentials,
} from "../../../utils/storage.js";
import { getCurrentAcademicYearOptions } from "../../config/api.js";
import { clearInternals, internalsEnabled } from "../../utils/internals.js";
import { clearHostelStatus, hostelEnabled, useHostelState } from "../../utils/hostel.js";
import { outpassEnabled } from "../../utils/outpass.js";
import { hasExamSeating } from "../../utils/slotTimes";
import ClassTimingsSheet from "../components/ClassTimingsSheet.jsx";
import { clearHandouts, handoutsEnabled } from "../../utils/handouts.js";
import HostelCheckModal from "../components/HostelCheckModal.jsx";

const SEMESTER_NAMES = {
  odd: "Odd sem",
  even: "Even sem",
  summer: "Summer",
  term3: "Term 3",
};

export default function NeoProfile({ settings = false }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [semester, setSemester] = useState("odd");
  const [academicYear, setAcademicYear] = useState("");
  const [yearOptions, setYearOptions] = useState([]);
  const [avatarSeed, setAvatarSeed] = useState(getAvatarSeed);
  const [sheet, setSheet] = useState(null); // "account" | "semester" | "avatar" | "timings" | null
  const [params, setParams] = useSearchParams();
  // search and links can open a sheet directly: /profile?open=timings
  useEffect(() => {
    if (params.get("open") === "logout") {
      setShowLogoutConfirm(true);
      setParams({}, { replace: true });
    } else if (params.get("open") === "timings") {
      setSheet("timings");
      setParams({}, { replace: true });
    }
  }, [params, setParams]);
  const [pinLink, setPinLink] = useState("");
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const [cropSrc, setCropSrc] = useState(""); // picture waiting to be cropped
  const fileInputRef = useRef(null);
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const credsSnapshotRef = useRef({ username: "", password: "" });

  useEffect(() => {
    const creds = getCredentials();
    if (creds) {
      setUsername(creds.username || "");
      setPassword(creds.password || "");
      credsSnapshotRef.current = {
        username: creds.username || "",
        password: creds.password || "",
      };
    }

    const storedSemester = localStorage.getItem("semester") || "odd";
    const validSemesters = new Set(["odd", "even", "summer", "term3"]);
    setSemester(validSemesters.has(storedSemester) ? storedSemester : "odd");

    const currentYear = new Date().getFullYear();
    const defaultYear = `${currentYear}-${(currentYear + 1).toString().slice(-2)}`;
    const storedYear = localStorage.getItem("academicYear") || defaultYear;
    setAcademicYear(storedYear);
    setYearOptions(Array.from(new Set([storedYear, ...getCurrentAcademicYearOptions()])));
  }, []);

  const pickPreset = (seed) => {
    setAvatarSeed(seed);
    storeAvatarSeed(seed);
    setAvatarError("");
    setSheet(null);
  };

  const closeCropper = () => {
    if (cropSrc.startsWith("blob:")) URL.revokeObjectURL(cropSrc);
    setCropSrc("");
  };

  const handlePinterest = async (e) => {
    e.preventDefault();
    if (!pinLink.trim()) {
      setAvatarError("Paste a Pinterest pin or profile link.");
      return;
    }
    setAvatarBusy(true);
    setAvatarError("");
    try {
      setCropSrc(await pinterestImageSource(pinLink));
    } catch (error) {
      setAvatarError(error.message || "Couldn't read that link.");
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleFilePicked = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      setAvatarError("");
      setCropSrc(deviceImageSource(file));
    } catch (error) {
      setAvatarError(error.message);
    }
  };

  const handleCropSaved = (dataUrl) => {
    setCustomAvatar(dataUrl);
    setAvatarSeed(getAvatarSeed());
    closeCropper();
    setPinLink("");
    setSheet(null);
    setToast({ show: true, message: "Profile picture updated.", type: "success" });
  };

  const handleSaveCreds = () => {
    const snapshot = credsSnapshotRef.current;
    const credsChanged =
      username.trim() !== snapshot.username || password !== snapshot.password;

    if (credsChanged) {
      clearCookies();
      clearInternals();
      clearHostelStatus();
      clearHandouts();
    }

    saveCredentials({ username: username.trim(), password });
    credsSnapshotRef.current = { username: username.trim(), password };
    setSheet(null);
    setToast({ show: true, message: "Credentials saved.", type: "success" });
  };

  const handleSemesterChange = (value) => {
    setSemester(value);
    localStorage.setItem("semester", value);
  };

  const handleAcademicYearChange = (value) => {
    setAcademicYear(value);
    localStorage.setItem("academicYear", value);
  };

  const confirmLogout = () => {
    disconnectLms();
    clearCredentials();
    clearCookies();
    clearInternals();
    clearHostelStatus();
    clearHandouts();
    ["timetable", "timetable_last_sync", "examMode", "seatingPlan", "cached_attendance", "cached_attendance_time"]
      .forEach((key) => localStorage.removeItem(key));
    navigate("/");
  };

  const savedId = credsSnapshotRef.current.username;
  const hostel = useHostelState();
  const profile = readProfile(savedId);
  const [courseCount,setCourseCount] = useState(null);
  useEffect(() => {
    let active = true;
    if (savedId && !settings) loadInternals().then(list => { if(active) setCourseCount(list.courses.length); }).catch(() => {});
    return () => { active = false; };
  }, [savedId, semester, academicYear, settings]);
  const fields = [
    ["Student name", profile?.name], ["Current department", profile?.department], ["Campus", profile?.campus],
    ["Regulation", profile?.regulation], ["Attendance policy", policyLabel(attendancePolicy(profile), profile)],
    ["Academic year", academicYear], ["Semester", SEMESTER_NAMES[semester]], ["Registered courses", courseCount == null ? null : courseCount + " · ERP results"],
    ["Last refreshed", profile?.at && new Date(profile.at).toLocaleString("en-IN", {timeZone:"Asia/Kolkata"}) + " IST"],
  ];
  const [showHostelCheck, setShowHostelCheck] = useState(false);
  const showOutpass = Boolean(savedId) && outpassEnabled() && hostelEnabled() && hostel !== "no";

  const logoutButton = (
    <button type="button" className="profile-logout" onClick={() => setShowLogoutConfirm(true)}>
      <MdLogout size={19} aria-hidden="true" /> Log out
    </button>
  );

  return (
    <NeoShell>
      {settings ? logoutButton : <section className="profile-card np-profile-data"><button className="profile-avatar" aria-label="Change avatar" onClick={()=>setSheet("avatar")}>{profile?.name?.[0] || "K"}</button>
        <p className="eyebrow">YOUR ACCOUNT</p><h2>{profile?.name || "Student profile"}</h2><p className="subtle">{academicYear} · {SEMESTER_NAMES[semester]}</p>
        <dl>{fields.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value || "Unavailable from ERP"}</dd></div>)}</dl>
        {logoutButton}
      </section>}
      {!settings && <details className="academic-disclosure">
        <summary>Account and study tools</summary>
        <SettingsGroup title="You">
          <SettingsRow
            icon={<MdPerson size={24} />}
            title="Account"
            description={savedId ? "ERP ID and password" : "Add your ERP ID and password"}
            onClick={() => setSheet("account")}
          />
          <SettingsRow
            icon={<MdCalendarMonth size={24} />}
            title="Semester"
            description={`${SEMESTER_NAMES[semester] || semester} · ${academicYear}`}
            onClick={() => setSheet("semester")}
          />
          <SettingsRow
            icon={<MdPeople size={24} />}
            title="Docs"
            description="Friends' timetables and attendance"
            onClick={() => navigate("/maddys")}
          />
          {showOutpass && (
            <SettingsRow
              icon={<MdExitToApp size={24} />}
              title="Outpass"
              description="Hostel outpass requests"
              onClick={() => (hostel === "yes" ? navigate("/outpass") : setShowHostelCheck(true))}
            />
          )}
        </SettingsGroup>

        <SettingsGroup title="Study">
          <SettingsRow
            icon={<MdSchool size={24} />}
            title="Grades"
            description="CGPA, SGPA and marks"
            onClick={() => navigate("/grades")}
          />
          {internalsEnabled() && (
            <SettingsRow
              icon={<MdFactCheck size={24} />}
              title="Internals"
              description="Marks inside each course"
              onClick={() => navigate("/internals")}
            />
          )}
          {handoutsEnabled() && (
            <SettingsRow
              icon={<MdMenuBook size={24} />}
              title="Handouts"
              description="Syllabus, outcomes and plan for each course"
              onClick={() => navigate("/handouts")}
            />
          )}
          {hasExamSeating() && (
            <SettingsRow
              icon={<MdEventNote size={24} />}
              title="Exams"
              description="Exam dates and seating"
              onClick={() => navigate("/exam")}
            />
          )}
        </SettingsGroup>
      </details>}
      <HostelCheckModal
        open={showHostelCheck}
        onClose={() => setShowHostelCheck(false)}
        onHostler={() => {
          setShowHostelCheck(false);
          navigate("/outpass");
        }}
      />

      {/* account sheet */}
      <NeoModal open={sheet === "account"} title="Account" onClose={() => setSheet(null)}>
        <p className="np-note" style={{ marginBottom: 16 }}>
          Your ERP login. It is stored on this device only.
        </p>
        <NeoField
          id="np-prof-user"
          label="University ID"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <NeoField
          id="np-prof-pass"
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <NeoButton type="button" onClick={handleSaveCreds}>
          Save
        </NeoButton>
      </NeoModal>

      {/* profile picture sheet */}
      <NeoModal
        open={sheet === "avatar"}
        title={cropSrc ? "Crop picture" : "Profile picture"}
        onClose={() => {
          closeCropper();
          setSheet(null);
        }}
      >
        {cropSrc ? (
          <AvatarCropper src={cropSrc} onSave={handleCropSaved} onCancel={closeCropper} />
        ) : (
        <>
        <div className="np-avatarpick">
          {AVATARS.map((name) => (
            <button
              key={name}
              type="button"
              className={`np-avatarpick__item${avatarSeed === name ? " is-on" : ""}`}
              onClick={() => pickPreset(name)}
              aria-label={`Use ${name}`}
            >
              <img src={avatarUrl(name)} alt="" draggable={false} />
            </button>
          ))}
        </div>

        <form onSubmit={handlePinterest} style={{ marginTop: 18 }}>
          <NeoField
            id="np-pin-link"
            label="Pinterest link"
            type="text"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            placeholder="pin.it/… or a Pinterest profile"
            value={pinLink}
            onChange={(e) => setPinLink(e.target.value)}
          />
          {avatarError && <p className="np-formerror" role="alert">{avatarError}</p>}
          <NeoButton loading={avatarBusy} loadingText="Fetching…">
            Use this picture
          </NeoButton>
        </form>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={handleFilePicked}
        />
        <button
          type="button"
          className="np-avatarpick__upload"
          disabled={avatarBusy}
          onClick={() => fileInputRef.current?.click()}
        >
          Choose from this device
        </button>
        </>
        )}
      </NeoModal>

      <ClassTimingsSheet open={sheet === "timings"} onClose={() => setSheet(null)} />

      {/* semester sheet */}
      <NeoModal open={sheet === "semester"} title="Semester" onClose={() => setSheet(null)}>
        <p className="np-note" style={{ marginBottom: 16 }}>
          Used for every sync and fetch across the app.
        </p>
        <div className="np-row">
          <NeoSelect
            id="np-prof-sem"
            label="Semester"
            value={semester}
            onChange={(e) => handleSemesterChange(e.target.value)}
          >
            <option value="odd">Odd</option>
            <option value="even">Even</option>
            <option value="summer">Summer</option>
            <option value="term3">Term 3</option>
          </NeoSelect>
          <NeoSelect
            id="np-prof-year"
            label="Academic year"
            value={academicYear}
            onChange={(e) => handleAcademicYearChange(e.target.value)}
          >
            {yearOptions.map((year) => (
              <option key={year} value={year}>{year}</option>
            ))}
          </NeoSelect>
        </div>
        <NeoButton type="button" onClick={() => setSheet(null)}>
          Done
        </NeoButton>
      </NeoModal>

      {/* logout confirm */}
      <NeoModal open={showLogoutConfirm} title="Log out?" onClose={() => setShowLogoutConfirm(false)}>
        <p className="np-note" style={{ marginBottom: 16 }}>
          This clears your credentials and timetable from this device.
        </p>
        <div className="np-modal__actions">
          <button type="button" className="np-btn np-btn--quiet" onClick={() => setShowLogoutConfirm(false)}>Cancel</button>
          <button type="button" className="np-btn np-btn--pink" onClick={confirmLogout}>Log out</button>
        </div>
      </NeoModal>

      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.show}
        onClose={() => setToast(prev => ({ ...prev, show: false }))}
      />
    </NeoShell>
  );
}
