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
      <Title>KLU ERP Login | KLU Student Timetable & Academic Tools</Title>
      <Meta name="description" content="Sign in to the independent KLU Student Utility Portal to access ERP-linked timetable, attendance, grades, and academic tools." />
      <Meta name="keywords" content="KLU ERP login, KL University timetable, KLU attendance, KLU student portal" />
      <Meta name="robots" content="noindex, follow" />
      <HeadLink rel="canonical" href="https://klu-student.vercel.app/" />
      <main className="np-shell">
        <header>
          <div className="st-brand">
            <span className="np-topbar__tile" aria-hidden="true">KL</span>
            <span className="st-brand-word">KL ST<small>Student Space</small></span>
          </div>
          <h1>Student Workspace</h1>
          <p>Access your timetable, attendance and grades from KL ERP.</p>
        </header>
        <section className="st-signin" aria-labelledby="signin-heading">
          <h2 id="signin-heading">Student sign-in</h2>
          <LoginForm onSuccess={() => navigate("/home", { replace: true })} />
        </section>

        <p className="np-foot">
          Just need the numbers? <Link to="/kl-attendance-calculator">Open the attendance calculator</Link>
        </p>
      </main>
    </div>
  );
}
