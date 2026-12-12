import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import NeoShell from "../Shell";
import GuestAuthModal from "../../components/GuestAuthModal";
import { getCredentials } from "../../../utils/storage";
import { Internals } from "../student-space/Internals";
import { useAssessments } from "../student-space/useAssessments";

export default function InternalsPage() {
  const friend = useLocation().state?.friendCredentials;
  const result = useAssessments(friend);
  const [login, setLogin] = useState(() => !friend && !getCredentials());
  return <NeoShell onRefresh={result.refresh} autoSyncing={result.loading}>
    {result.loading && <p className="module-message" role="status">Loading assessments…</p>}
    {result.error && <p role="alert">{result.error} <button className="secondary" onClick={result.refresh}>Retry</button></p>}
    {(result.courses.length > 0 || (!result.loading && !result.error)) && <Internals data={{courses: result.courses, academic_year: friend?.academicYear || localStorage.getItem("academicYear"), semester: friend?.semester || localStorage.getItem("semester")}}/>}
    <GuestAuthModal isOpen={login} onClose={() => setLogin(false)} pageType="internals" onSuccess={() => {setLogin(false); result.refresh();}}/>
  </NeoShell>;
}
