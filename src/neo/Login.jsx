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
      <Title>KL Timetable &amp; KLU Attendance Calculator | KL ST</Title>
      <Meta name="description" content="View your KLU timetable, class timings, rooms and internal marks from KL University ERP. Calculate attendance and plan how many classes you can miss." />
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
          <LoginForm offerLms onSuccess={() => navigate("/home", { replace: true })} />
        </section>

        <p className="np-foot">
          <Link to="/kl-attendance-calculator">Use the attendance calculator</Link> without signing in.
        </p>
        <section className="st-guide">
          <h2>KL University student questions</h2>
          <details>
            <summary>How do I check my KLU timetable for this semester?</summary>
            <p>Select your academic year and semester above, then sign in. Open Weekly timetable to see your lectures, labs and room numbers by day.</p>
          </details>
          <details>
            <summary>Where can I see my next class and room?</summary>
            <p>Open Today to find your next class. Look below the course name for the class type and room. The start time appears on the left.</p>
          </details>
          <details>
            <summary>Why is a class missing from my KL ERP timetable?</summary>
            <p>Check the academic year and semester first. If the class is still missing, compare your schedule with the official portal using the <Link to="/erp-guide">KLU ERP guide</Link>. Ask your department about any recent section changes.</p>
          </details>
          <details>
            <summary>How many classes can I miss and keep 85% attendance?</summary>
            <p>For equally weighted classes, attending 18 out of 20 gives you 90%. Missing one more leaves you at 18 out of 21 (85.71%). Missing two drops you to 81.82%. Enter your own counts and target in the <Link to="/attendance-calculator">KLU attendance calculator</Link>.</p>
          </details>
          <details>
            <summary>How do I calculate LTPS attendance?</summary>
            <p>Use the <Link to="/kl-attendance-calculator">KL attendance calculator</Link> to enter lecture, tutorial, practical and skill attendance separately. Check the weights for your course before comparing the estimate with ERP.</p>
          </details>
          <details>
            <summary>Where can I check my KLU internal marks?</summary>
            <p>Sign in and open Internals. Select a course to review the assessments recorded so far. A missing score may still be awaiting entry.</p>
          </details>
          <details>
            <summary>How do I calculate SGPA and CGPA at KLU?</summary>
            <p>Multiply each grade point by its course credits, add the results and divide by total credits. Use one semester for SGPA and all applicable semesters for CGPA. Try the <Link to="/cgpa-calculator">SGPA and CGPA calculator</Link>.</p>
          </details>
          <p>KL ST is an independent student tool. Browse more <Link to="/student-resources">KLU student guides</Link>.</p>
        </section>
      </main>
    </div>
  );
}
