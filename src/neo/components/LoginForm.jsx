import React, { useState } from "react";
import axios from "axios";
import { connectLms, lmsMessage } from "../student-space/lms";
import { NeoButton, NeoField, NeoSelect } from "../NeoKit.jsx";
import { saveCredentials, saveCookies } from "../../../utils/storage.js";
import { getFormData, API_CONFIG, getCurrentAcademicYearOptions } from "../../config/api.js";

const SEMESTERS = ["odd", "even", "summer", "term3"];
const WRONG_LOGIN = "Wrong ID or password. Check them and try again.";

function defaultYear() {
  const year = new Date().getFullYear();
  return `${year}-${(year + 1).toString().slice(-2)}`;
}

/** Turns whatever the backend said into one clear line. */
function readableError(message, status) {
  const text = typeof message === "string" ? message.trim() : "";
  if (status === 401 || /invalid credentials|incorrect password|wrong (?:id|password)|unauthorized/i.test(text)) {
    return WRONG_LOGIN;
  }
  if (status >= 500) return "The timetable service couldn't complete the ERP login. Try again shortly.";
  return text || "Couldn't reach the timetable service. Check your connection and try again.";
}

/**
 * The one ERP login form (login screen and the guest sheets both use it).
 * On success the credentials, session and timetable are stored and
 * `onSuccess(responseData)` is called.
 */
export default function LoginForm({ idPrefix = "np-login", submitLabel = "Log in", onSuccess, onError, offerLms = false }) {
  const [withLms, setWithLms] = useState(false);
  const [lmsPassword, setLmsPassword] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [semester, setSemester] = useState(() => {
    const stored = localStorage.getItem("semester");
    return SEMESTERS.includes(stored) ? stored : "odd";
  });
  const [academicYear, setAcademicYear] = useState(() => localStorage.getItem("academicYear") || defaultYear());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const yearOptions = Array.from(new Set([academicYear, defaultYear(), ...getCurrentAcademicYearOptions()]));

  const fail = (message) => {
    setError(message);
    onError?.(message);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const id = username.trim();
    if (!id || !password) {
      fail("Enter your University ID and password.");
      return;
    }

    if (withLms && !lmsPassword) return fail("Enter your KL LMS password or uncheck Connect KL LMS.");
    setBusy(true);
    setError("");
    try {
      const form = getFormData(id, password, "", semester, academicYear, "");
      const res = await axios.post(API_CONFIG.FETCH_URL, form);

      if (!res.data?.success) {
        fail(readableError(res.data?.message));
        return;
      }

      saveCredentials({ username: id, password });
      if (res.data.cookies) saveCookies(res.data.cookies);
      if (res.data.timetable) localStorage.setItem("timetable", JSON.stringify(res.data.timetable));
      localStorage.setItem("semester", semester);
      localStorage.setItem("academicYear", academicYear);
      sessionStorage.removeItem("lmsLoginError");
      if (withLms) {
        setConnecting(true);
        try {
          await connectLms(id, lmsPassword);
        } catch (err) {
          sessionStorage.setItem("lmsLoginError", lmsMessage(err.message));
        } finally {
          setConnecting(false);
          setLmsPassword("");
        }
      }
      await onSuccess?.(res.data);
    } catch (err) {
      fail(readableError(err.response?.data?.detail || err.response?.data?.message, err.response?.status));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <NeoField
        id={`${idPrefix}-user`}
        label="University ID"
        inputMode="numeric"
        placeholder="2400030000"
        autoComplete="username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
      />
      <NeoField
        id={`${idPrefix}-pass`}
        label="Password"
        type="password"
        placeholder="Your ERP password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <div className="np-row">
        <NeoSelect
          id={`${idPrefix}-sem`}
          label="Semester"
          value={semester}
          onChange={(e) => setSemester(e.target.value)}
        >
          <option value="odd">Odd</option>
          <option value="even">Even</option>
          <option value="summer">Summer</option>
          <option value="term3">Term 3</option>
        </NeoSelect>
        <NeoSelect
          id={`${idPrefix}-year`}
          label="Academic year"
          value={academicYear}
          onChange={(e) => setAcademicYear(e.target.value)}
        >
          {yearOptions.map((year) => (
            <option key={year} value={year}>{year}</option>
          ))}
        </NeoSelect>
      </div>

      {offerLms && <div className="lms-option">
        <label><input type="checkbox" checked={withLms} disabled={busy}
          onChange={e => { setWithLms(e.target.checked); setLmsPassword(""); }} />
          Connect KL LMS for HA and ALM deadlines (optional)
        </label>
        {withLms && <>
          <NeoField id={idPrefix + "-lms"} label="KL LMS password" type="password"
            placeholder="Your LMS password" autoComplete="off" value={lmsPassword}
            onChange={e => setLmsPassword(e.target.value)} />
          <p className="np-formnote">We send your University ID and LMS password through this app to KL LMS. Only the LMS session is saved for up to 8 hours.</p>
        </>}
      </div>}
      {error && <p className="np-formerror" role="alert">{error}</p>}

      <NeoButton loading={busy} loadingText={connecting ? "Connecting KL LMS…" : "Logging in…"}>
        {submitLabel}
      </NeoButton>

      <p className="np-formnote">The timetable service uses your credentials to sign in to KL ERP. After login, this app saves them on this device.</p>
    </form>
  );
}
