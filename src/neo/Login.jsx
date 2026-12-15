import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Title, Meta, Link as HeadLink } from "react-head";
import LoginForm from "./components/LoginForm.jsx";
import "./neo.css";
import "./core.css";

export default function NeoLogin() {
  const navigate = useNavigate();

  return (
    <div className="np-screen st-login">
      <Title>KL Timetable &amp; Attendance Calculator | KL ST</Title>
      <Meta name="description" content="Check your KL University weekly timetable, class times and rooms with KL ST. Track attendance and internal marks or use the free attendance calculator without signing in." />
      <Meta name="robots" content="index, follow" />
      <HeadLink rel="canonical" href="https://klu-student.vercel.app/" />
      <main className="np-shell">
        <header>
          <div className="st-brand">
            <span className="np-topbar__tile" aria-hidden="true">KL</span>
            <span className="st-brand-word">KL ST<small>Student Space</small></span>
          </div>
          <h1>KL Timetable</h1>
          <p>Check your weekly class schedule, rooms, attendance and internal marks from KL University ERP.</p>
        </header>
        <section className="st-signin" aria-labelledby="signin-heading">
          <h2 id="signin-heading">Student sign-in</h2>
          <LoginForm onSuccess={() => navigate("/home", { replace: true })} />
        </section>

        <p className="np-foot">
          <Link to="/kl-attendance-calculator">Use the attendance calculator</Link> without signing in.
        </p>
        <section className="st-guide">
          <h2>How to check your KL timetable</h2>
          <p>Select your academic year and semester before signing in. Today shows your current and next classes with room numbers. Open Weekly timetable to plan the rest of your week.</p>
          <p>If a class is missing, check that you selected the right semester and confirm any changes in the <Link to="/erp-guide">official ERP portal using our guide</Link>.</p>
          <p>KL ST is an independent student tool. Explore the <Link to="/cgpa-calculator">CGPA calculator</Link> and <Link to="/student-resources">student guides</Link>.</p>
        </section>
      </main>
    </div>
  );
}
