import React, { lazy, Suspense, useEffect } from "react";
import { HeadProvider, Title } from "react-head";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { hasExamSeating } from "./utils/slotTimes";
import { SyncProvider } from "./contexts/SyncContext";
import AuthGuard from "./components/AuthGuard.jsx";
import GoogleAnalytics from "./components/GoogleAnalytics.jsx";
import HomePage from "./neo/pages/Home.jsx";
import { useAppUpdater } from "./hooks/useAppUpdater";
import "./neo/neo.css";
import "./neo/core.css";

// Today is in the main bundle so a returning user sees their day at once.
// Every other screen is its own chunk, fetched (from the service-worker cache
// after the first visit) when it is first needed.
const pages = {
  login: () => import("./neo/Login.jsx"),
  timetable: () => import("./neo/pages/Timetable.jsx"),
  attendance: () => import("./neo/pages/Attendance.jsx"),
  profile: () => import("./neo/pages/Profile.jsx"),
  grades: () => import("./neo/pages/Grades.jsx"),
  internals: () => import("./neo/pages/Internals.jsx"),
  outpass: () => import("./neo/pages/Outpass.jsx"),
  handouts: () => import("./neo/pages/Handouts.jsx"),
  nanar: () => import("./neo/pages/Nanar.jsx"),
  subjects: () => import("./neo/pages/Subjects.jsx"),
  maddys: () => import("./neo/pages/Maddys.jsx"),
  maddyClass: () => import("./neo/pages/MaddyClassInfo.jsx"),
  maddyTimetable: () => import("./neo/pages/MaddyTimetable.jsx"),
  exam: () => import("./neo/pages/Exam.jsx"),
  calculator: () => import("./neo/pages/Calculator.jsx"),
};

const LoginPage = lazy(pages.login);
const TimetablePage = lazy(pages.timetable);
const AttendancePage = lazy(pages.attendance);
const ProfilePage = lazy(pages.profile);
const GradesPage = lazy(pages.grades);
const InternalsPage = lazy(pages.internals);
const OutpassPage = lazy(pages.outpass);
const HandoutsPage = lazy(pages.handouts);
const NanarPage = lazy(pages.nanar);
const SubjectsPage = lazy(pages.subjects);
const MaddysPage = lazy(pages.maddys);
const MaddyClassInfo = lazy(pages.maddyClass);
const MaddyTimetable = lazy(pages.maddyTimetable);
const ExamPage = lazy(pages.exam);
const CalculatorPage = lazy(pages.calculator);
const PublicPages = lazy(() => import("./neo/pages/PublicPages.jsx"));

/** Exams only exists in the ERP for Vijayawada IDs (a friend's view is judged by the friend's ID). */
function ExamRoute() {
  const friend = useLocation().state?.friendCredentials;
  if (!hasExamSeating(friend ? friend.username : null)) return <Navigate to="/home" replace />;
  return <ExamPage />;
}

const whenIdle = (fn) =>
  "requestIdleCallback" in window ? window.requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 1500);

function App() {
  // New builds download in the background and swap in when the app isn't in use
  useAppUpdater();


  // full-bleed dark canvas, app-wide
  useEffect(() => {
    document.body.classList.add("np-body");
    return () => document.body.classList.remove("np-body");
  }, []);

  // Once the first screen is up, warm the other tabs so switching is instant.
  useEffect(() => {
    whenIdle(() => {
      pages.timetable();
      pages.attendance();
      pages.profile();
    });
  }, []);

  return (
    <HeadProvider>
        <Title>KL ST | Student Workspace</Title>
        <SyncProvider>
          <Router>
            <GoogleAnalytics />

            <div className="app-wrapper">
              <Suspense fallback={<div className="np-boot" aria-busy="true" />}>
                <Routes>
                  <Route path="/" element={
                    <AuthGuard>
                      <LoginPage />
                    </AuthGuard>
                  } />
                  <Route path="/home" element={<HomePage />} />
                  <Route path="/timetable" element={<TimetablePage />} />
                  <Route path="/subjects" element={<SubjectsPage />} />
                  <Route path="/maddys" element={<MaddysPage />} />
                  <Route path="/maddys/:id/class" element={<MaddyClassInfo />} />
                  <Route path="/maddys/:id/timetable" element={<MaddyTimetable />} />
                  <Route path="/attendance" element={<AttendancePage />} />
                  <Route path="/grades" element={<GradesPage />} />
                  <Route path="/internals" element={<InternalsPage />} />
                  <Route path="/outpass" element={<OutpassPage />} />
                  <Route path="/handouts" element={<HandoutsPage />} />
                  <Route path="/nanar" element={<NanarPage />} />
                  <Route path="/settings" element={<ProfilePage settings />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/exam" element={<ExamRoute />} />
                  <Route path="/kl-calculator" element={<CalculatorPage />} />
                  <Route path="/kl-attendance-calculator" element={<CalculatorPage />} />
                  <Route path="/attendance-calculator" element={<PublicPages />} />
                  <Route path="/erp-guide" element={<PublicPages />} />
                  <Route path="/cgpa-calculator" element={<PublicPages />} />
                  <Route path="/student-resources" element={<PublicPages />} />
                  <Route path="/student-resources/how-to-calculate-cgpa" element={<PublicPages />} />
                  <Route path="/student-resources/how-to-calculate-attendance" element={<PublicPages />} />
                  <Route path="/student-resources/erp-access-guide" element={<PublicPages />} />
                  <Route path="/about" element={<PublicPages />} />
                  <Route path="/contact" element={<PublicPages />} />
                  <Route path="/privacy-policy" element={<PublicPages />} />
                  <Route path="/terms-and-conditions" element={<PublicPages />} />
                  <Route path="/disclaimer" element={<PublicPages />} />
                </Routes>
              </Suspense>
            </div>
          </Router>
        </SyncProvider>
    </HeadProvider>
  );
}

export default App;
