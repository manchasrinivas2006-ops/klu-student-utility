import React, { useMemo, useState } from "react";
import { Title, Meta, Link as HeadLink } from "react-head";
import { Link, useLocation } from "react-router-dom";
import "./PublicPages.css";

const ERP_URL = "https://erp.kluniversity.in/";

const pageData = {
  "/erp-guide": {
    title: "KLU ERP Guide | Official ERP Access & Student Information",
    description: "Independent guide to accessing and using the KL University official ERP portal safely.",
  },
  "/cgpa-calculator": {
    title: "KLU CGPA Calculator | Calculate SGPA and CGPA",
    description: "Calculate SGPA and CGPA by entering course credits and grade points. This is an independent student tool.",
  },
  "/attendance-calculator": {
    title: "KLU Attendance Calculator | Required Classes & Maximum Absences",
    description: "Calculate attendance percentage, additional classes required, and maximum classes that can be missed.",
  },
  "/student-resources": {
    title: "KL University Student Resources | Academic Guides",
    description: "Useful academic planning, timetable, attendance, SGPA, CGPA, and ERP guides for KL University students.",
  },
  "/student-resources/how-to-calculate-cgpa": {
    title: "How to Calculate CGPA | KL University Guide",
    description: "Understand credit-weighted SGPA and CGPA calculations with examples and the independent CGPA calculator.",
  },
  "/student-resources/how-to-calculate-attendance": {
    title: "How to Calculate Attendance Percentage | KLU Guide",
    description: "Learn the attendance percentage formula and how to estimate classes required or classes that may be missed.",
  },
  "/student-resources/erp-access-guide": {
    title: "How to Access the KLU ERP Portal",
    description: "Step-by-step guide to opening the official KL University ERP safely.",
  },
  "/about": {
    title: "About KLU Student Utility Portal",
    description: "Learn about the independent student utility website and the tools it provides.",
  },
  "/contact": {
    title: "Contact KLU Student Utility Portal",
    description: "Contact the independent KLU Student Utility Portal.",
  },
  "/privacy-policy": {
    title: "Privacy Policy | KLU Student Utility Portal",
    description: "Privacy practices for the independent KLU Student Utility Portal.",
  },
  "/terms-and-conditions": {
    title: "Terms and Conditions | KLU Student Utility Portal",
    description: "Terms for using the independent KLU Student Utility Portal.",
  },
  "/disclaimer": {
    title: "Disclaimer | KLU Student Utility Portal",
    description: "Important limitations and unofficial status of the KLU Student Utility Portal.",
  },
};

function PublicShell({ children }) {
  const { pathname } = useLocation();
  const nav = [
    ["/", "Home"],
    ["/timetable", "Timetable"],
    ["/erp-guide", "ERP Guide"],
    ["/cgpa-calculator", "CGPA"],
    ["/attendance-calculator", "Attendance"],
    ["/student-resources", "Resources"],
  ];
  return (
    <div className="public-page">
      <header className="public-header">
        <Link className="public-brand" to="/" aria-label="KLU Student Utility Portal home">
          <span>KL</span>
          <strong>KLU Student Utility</strong>
        </Link>
        <nav className="public-nav" aria-label="Primary navigation">
          {nav.map(([to, label]) => (
            <Link key={to} className={pathname === to ? "active" : ""} to={to}>{label}</Link>
          ))}
        </nav>
      </header>
      <main>{children}</main>
      <footer className="public-footer">
        <div>
          <strong>KLU Student Utility Portal</strong>
          <p>Independent student tools. Not affiliated with or endorsed by KL University.</p>
        </div>
        <nav aria-label="Policy and information">
          <Link to="/about">About</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/privacy-policy">Privacy Policy</Link>
          <Link to="/terms-and-conditions">Terms</Link>
          <Link to="/disclaimer">Disclaimer</Link>
        </nav>
      </footer>
    </div>
  );
}

function PublicMeta({ pathname }) {
  const data = pageData[pathname] || pageData["/student-resources"];
  const url = `https://klu-student.vercel.app${pathname}`;
  return (
    <>
      <Title>{data.title}</Title>
      <Meta name="description" content={data.description} />
      <Meta name="robots" content="index, follow" />
      <HeadLink rel="canonical" href={url} />
      <Meta property="og:title" content={data.title} />
      <Meta property="og:description" content={data.description} />
      <Meta property="og:type" content="website" />
      <Meta property="og:url" content={url} />
      <Meta property="og:image" content="https://klu-student.vercel.app/maskable_icon_x512.png" />
      <Meta name="twitter:card" content="summary_large_image" />
      <Meta name="twitter:title" content={data.title} />
      <Meta name="twitter:description" content={data.description} />
      <Meta name="twitter:image" content="https://klu-student.vercel.app/maskable_icon_x512.png" />
    </>
  );
}

function ContentPage({ title, intro, children }) {
  return (
    <div className="public-container">
      <header className="public-hero"><h1>{title}</h1>{intro && <p>{intro}</p>}</header>
      <article className="public-content">{children}</article>
    </div>
  );
}

function ErpGuide() {
  return (
    <ContentPage title="KLU ERP Guide" intro="Independent instructions for finding and using the official KL University ERP portal.">
      <section className="public-callout">
        <h2>Official ERP portal</h2>
        <p>Use the official portal directly. This website will never ask for your ERP password.</p>
        <a className="public-button" href={ERP_URL} target="_blank" rel="noopener noreferrer">Open KL University ERP</a>
      </section>
      <h2>How to access it</h2>
      <ol>
        <li>Open the official ERP address above.</li>
        <li>Enter your ERP username and password only on the university portal.</li>
        <li>Complete any university-provided CAPTCHA or MFA step.</li>
        <li>Sign out after using a shared or public device.</li>
      </ol>
      <h2>Common access issues</h2>
      <p>Check the ERP address, your username format, internet connection, CAPTCHA, password status, and MFA registration. If the portal remains unavailable, contact the appropriate official university support channel.</p>
      <h2>Safe usage</h2>
      <ul>
        <li>Do not enter ERP credentials on this website or in an unexpected pop-up.</li>
        <li>Do not share passwords or MFA codes.</li>
        <li>Verify information from the ERP against official notices.</li>
      </ul>
      <h2>Frequently asked questions</h2>
      <h3>Does this portal store ERP credentials?</h3>
      <p>No. This page contains only a link to the official ERP. Do not provide credentials here.</p>
      <h3>Can this website show private ERP records?</h3>
      <p>No. Only authorized ERP features can provide private student records, and the official university portal should be used for them.</p>
    </ContentPage>
  );
}

const defaultRows = [
  { name: "", credits: "4", grade: "10" },
  { name: "", credits: "3", grade: "9" },
];

function CgpaCalculator() {
  const [rows, setRows] = useState(defaultRows);
  const [previousCredits, setPreviousCredits] = useState("");
  const [previousPoints, setPreviousPoints] = useState("");
  const [error, setError] = useState("");

  const gradeOptions = [
    ["10", "O / 10"], ["9", "A+ / 9"], ["8", "A / 8"], ["7", "B+ / 7"],
    ["6", "B / 6"], ["5", "C / 5"], ["4", "P / 4"], ["0", "F / 0"],
  ];

  const calculation = useMemo(() => {
    let credits = 0;
    let weighted = 0;
    for (const row of rows) {
      const c = Number(row.credits);
      const g = Number(row.grade);
      if (!Number.isFinite(c) || c <= 0 || !Number.isFinite(g) || g < 0 || g > 10) {
        return { error: "Enter valid credits and a grade point between 0 and 10." };
      }
      credits += c;
      weighted += c * g;
    }
    if (credits === 0) return { error: "" };
    let cgpa = weighted / credits;
    let totalCredits = credits;
    let totalWeighted = weighted;
    if (previousCredits !== "" || previousPoints !== "") {
      const pc = Number(previousCredits);
      const pp = Number(previousPoints);
      if (!Number.isFinite(pc) || pc < 0 || !Number.isFinite(pp) || pp < 0 || pp > 10) {
        return { error: "Enter valid previous total credits and a previous CGPA from 0 to 10." };
      }
      if (pc > 0) {
        totalCredits += pc;
        totalWeighted += pc * pp;
        cgpa = totalWeighted / totalCredits;
      }
    }
    return { result: { sgpa: weighted / credits, cgpa, credits, weighted, totalCredits, totalWeighted }, error: "" };
  }, [rows, previousCredits, previousPoints]);
  const result = calculation.result;
  const visibleError = calculation.error || error;

  const update = (index, field, value) => setRows(rows.map((row, i) => i === index ? { ...row, [field]: value } : row));
  const reset = () => { setRows(defaultRows); setPreviousCredits(""); setPreviousPoints(""); setError(""); };

  return (
    <ContentPage title="KLU CGPA / SGPA Calculator" intro="A credit-weighted estimate for SGPA and CGPA. This mapping is a configurable assumption, not an official university result.">
      <div className="public-calculator">
        <div className="calculator-grid">
          {rows.map((row, index) => (
            <div className="subject-row" key={index}>
              <label>Subject name
                <input value={row.name} onChange={(e) => update(index, "name", e.target.value)} placeholder="Optional" />
              </label>
              <label>Credits
                <input type="number" min="0" step="0.5" value={row.credits} onChange={(e) => update(index, "credits", e.target.value)} />
              </label>
              <label>Grade point
                <select value={row.grade} onChange={(e) => update(index, "grade", e.target.value)}>
                  {gradeOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <button type="button" className="remove-button" onClick={() => setRows(rows.filter((_, i) => i !== index))} disabled={rows.length === 1} aria-label={`Remove subject ${index + 1}`}>Remove</button>
            </div>
          ))}
        </div>
        <div className="calculator-actions">
          <button type="button" onClick={() => setRows([...rows, { name: "", credits: "", grade: "10" }])}>Add subject</button>
          <button type="button" onClick={reset}>Reset</button>
        </div>
        <div className="previous-grade">
          <h2>Previous semester totals (optional)</h2>
          <label>Previous completed credits
            <input type="number" min="0" step="0.5" value={previousCredits} onChange={(e) => setPreviousCredits(e.target.value)} />
          </label>
          <label>Previous CGPA
            <input type="number" min="0" max="10" step="0.01" value={previousPoints} onChange={(e) => setPreviousPoints(e.target.value)} />
          </label>
        </div>
        {visibleError && <p className="calculator-error" role="alert">{visibleError}</p>}
        {result && (
          <div className="calculator-result" aria-live="polite">
            <strong>{previousCredits || previousPoints ? "Estimated CGPA" : "Estimated SGPA"}: {result.cgpa.toFixed(2)}</strong>
            {previousCredits || previousPoints ? <p>SGPA for this semester: {result.sgpa.toFixed(2)}</p> : null}
            <p>Total current credits: {result.credits}</p>
            <p>Total weighted grade points: {result.weighted.toFixed(2)}</p>
            {previousCredits || previousPoints ? <p>Combined credits: {result.totalCredits}; combined weighted points: {result.totalWeighted.toFixed(2)}</p> : null}
            <p>Formula: weighted grade points ÷ total credits.</p>
          </div>
        )}
      </div>
      <h2>Calculation example</h2>
      <p>A 4-credit course with grade point 9 contributes 36 weighted points. A 3-credit course with grade point 8 contributes 24. Their SGPA is (36 + 24) ÷ (4 + 3) = 8.57.</p>
      <p>Grade labels should be checked against current university regulations. This independent calculator does not claim an official university grade conversion.</p>
    </ContentPage>
  );
}

function AttendanceCalculatorPage() {
  const [attended, setAttended] = useState("");
  const [total, setTotal] = useState("");
  const [target, setTarget] = useState("75");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const calculate = () => {
    const a = Number(attended);
    const t = Number(total);
    const r = Number(target);
    if (!Number.isInteger(a) || !Number.isInteger(t) || a < 0 || t <= 0 || a > t) {
      setError("Enter whole numbers: attended must be at least 0 and no more than total classes.");
      setResult(null);
      return;
    }
    if (!Number.isFinite(r) || r <= 0 || r > 100) {
      setError("Enter a target percentage greater than 0 and no more than 100.");
      setResult(null);
      return;
    }
    setError("");
    const percentage = (a / t) * 100;
    const ratio = r / 100;
    let required = 0;
    let impossible = false;
    if (percentage >= r) required = 0;
    else if (r === 100) impossible = true;
    else {
      const value = Math.ceil((ratio * t - a) / (1 - ratio));
      required = value;
      if (r === 100) impossible = true;
    }
    const maxMiss = percentage >= r ? Math.max(0, Math.floor((a - ratio * t) / ratio)) : 0;
    setResult({ percentage, required, maxMiss, impossible });
  };

  const reset = () => { setAttended(""); setTotal(""); setTarget("75"); setError(""); setResult(null); };

  return (
    <ContentPage title="KLU Attendance Calculator" intro="Calculate your current percentage and attendance planning estimates. Actual requirements depend on the applicable university regulations.">
      <div className="public-calculator">
        <div className="attendance-input-grid">
          <label>Classes attended
            <input type="number" min="0" step="1" value={attended} onChange={(e) => setAttended(e.target.value)} />
          </label>
          <label>Total classes
            <input type="number" min="1" step="1" value={total} onChange={(e) => setTotal(e.target.value)} />
          </label>
          <label>Target percentage
            <input type="number" min="1" max="99" step="0.1" value={target} onChange={(e) => setTarget(e.target.value)} />
          </label>
        </div>
        <div className="calculator-actions">
          <button type="button" onClick={calculate}>Calculate</button>
          <button type="button" onClick={reset}>Reset</button>
        </div>
        {error && <p className="calculator-error" role="alert">{error}</p>}
        {result && (
          <div className="calculator-result" aria-live="polite">
            <strong>Current attendance: {result.percentage.toFixed(2)}%</strong>
            {result.impossible ? (
              <p>100% is mathematically impossible to reach unless every future class is attended and the required formula outcome matches current records.</p>
            ) : result.required > 0 ? (
              <p>Additional classes to attend consecutively: {result.required}.</p>
            ) : (
              <p>Target already reached. Maximum additional classes that may be missed while maintaining the target: {result.maxMiss}.</p>
            )}
            <p>Formula: (Classes attended ÷ Total classes) × 100.</p>
            <p>For a target R, required future classes are ceil((R × T − A) ÷ (1 − R)).</p>
          </div>
        )}
      </div>
      <h2>Example</h2>
      <p>If 34 of 40 classes are attended, the percentage is 85%. To reach 90%, the estimate is ceil((0.90 × 40 − 34) ÷ 0.10) = 2 additional classes attended consecutively.</p>
      <p><Link to="/student-resources/how-to-calculate-attendance">Read the attendance calculation guide</Link>.</p>
    </ContentPage>
  );
}

function ResourcesPage() {
  const resources = [
    ["/student-resources/how-to-calculate-cgpa", "How to Calculate CGPA", "Understand weighted grade points, credits, SGPA and CGPA."],
    ["/student-resources/how-to-calculate-attendance", "How to Calculate Attendance", "Learn the percentage and future-class formulas."],
    ["/student-resources/erp-access-guide", "ERP Access Guide", "A safe guide to opening and using the official ERP."],
  ];
  return (
    <ContentPage title="KL University Student Resources" intro="Original guides for academic planning and common student tasks.">
      <div className="resource-grid">
        {resources.map(([to, title, text]) => (
          <Link className="resource-card" key={to} to={to}>
            <h2>{title}</h2><p>{text}</p><span>Read guide</span>
          </Link>
        ))}
      </div>
      <h2>Academic planning checklist</h2>
      <ul>
        <li>Confirm the semester timetable against official notices.</li>
        <li>Track attended and conducted classes consistently.</li>
        <li>Keep a target buffer rather than relying only on the minimum.</li>
        <li>Check exam and assessment information in official ERP pages.</li>
      </ul>
    </ContentPage>
  );
}

function CgpaGuide() {
  return (
    <ContentPage title="How to Calculate CGPA" intro="A practical guide to credit-weighted SGPA and CGPA calculations.">
      <h2>SGPA formula</h2>
      <p><strong>SGPA = Sum of (course credits × grade points) ÷ Sum of course credits</strong></p>
      <h2>Example</h2>
      <p>A 4-credit course at grade point 9 adds 36. A 3-credit course at grade point 8 adds 24. The SGPA is (36 + 24) ÷ 7 = 8.57.</p>
      <h2>CGPA</h2>
      <p>Add the grade points from all applicable completed semesters and divide by the combined credits. If your previous total CGPA and credits are available, combine them with the current semester credits.</p>
      <p><Link to="/cgpa-calculator">Use the KLU CGPA Calculator</Link>.</p>
      <h2>Frequently asked questions</h2>
      <h3>Are these results official?</h3>
      <p>No. Verify the active university grade mapping and current regulations through official sources.</p>
    </ContentPage>
  );
}

function AttendanceGuide() {
  return (
    <ContentPage title="How to Calculate Attendance Percentage" intro="A direct guide to checking attendance and planning additional classes.">
      <h2>Current percentage</h2>
      <p><strong>Attendance percentage = Classes attended ÷ Total classes × 100</strong></p>
      <h2>Additional classes required</h2>
      <p>For target percentage R, attended classes A, and total classes T:</p>
      <p><strong>N = max(0, ceil((R × T − A) ÷ (1 − R)))</strong></p>
      <p>This formula assumes all additional classes are attended. Reaching 100% may not be possible from the current record.</p>
      <p><Link to="/attendance-calculator">Use the KLU Attendance Calculator</Link>.</p>
    </ContentPage>
  );
}

function ErpAccessGuide() {
  return (
    <ContentPage title="How to Access the KLU ERP Portal" intro="Use the university's official portal without sharing credentials with third-party pages.">
      <ol>
        <li>Open <a href={ERP_URL} target="_blank" rel="noopener noreferrer">the official KLU ERP</a>.</li>
        <li>Check that the address belongs to the KL University ERP before signing in.</li>
        <li>Enter your username and password only on that official page.</li>
        <li>Complete CAPTCHA or MFA if requested.</li>
        <li>Sign out after use, especially on a shared device.</li>
      </ol>
      <p><Link to="/erp-guide">View the full ERP guide</Link>.</p>
    </ContentPage>
  );
}

function ContactPage() {
  const [status, setStatus] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const contactEmail = import.meta.env.VITE_CONTACT_EMAIL?.trim();

  const submit = (event) => {
    event.preventDefault();
    if (!name.trim() || !email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/) || message.trim().length < 10) {
      setStatus("Please enter your name, a valid email, and a message of at least 10 characters.");
      return;
    }
    if (!contactEmail) {
      setStatus("A contact recipient is not configured yet. Please do not send passwords or private student data.");
      return;
    }
    const subject = encodeURIComponent(`KLU Student Utility contact — ${name.trim()}`);
    const body = encodeURIComponent(`Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`);
    window.location.href = `mailto:${contactEmail}?subject=${subject}&body=${body}`;
  };

  return (
    <ContentPage title="Contact Us" intro="Questions or feedback about this independent student utility portal can be sent using the form below.">
      <form className="public-form" onSubmit={submit}>
        <label>Name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
        <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
        <label>Message<textarea value={message} onChange={(e) => setMessage(e.target.value)} rows="7" /></label>
        <button type="submit">Prepare email</button>
        {status && <p role="status" className="calculator-error">{status}</p>}
      </form>
      <p>Do not submit passwords, OTPs, ERP session details, or other private student records.</p>
    </ContentPage>
  );
}

function AboutPage() {
  return (
    <ContentPage title="About Us" intro="An independent set of academic utilities for KL University students.">
      <p>KLU Student Utility Portal was created to make commonly needed academic tasks easier to access, including timetable viewing, attendance planning, grade calculations, ERP guidance, and student resources.</p>
      <p>The portal is independent and unofficial. It is not owned, operated, partnered with, or endorsed by KL University or KL Deemed to be University.</p>
      <p>Calculators provide estimates based on user-supplied inputs. Timetable and ERP information must be verified against official sources.</p>
    </ContentPage>
  );
}

function PrivacyPage() {
  return (
    <ContentPage title="Privacy Policy" intro="How this website describes its data practices.">
      <h2>Information and local storage</h2>
      <p>ERP-linked features may store academic data and optional login/session values in browser local storage on the user's device. The website does not operate a separate account database.</p>
      <h2>ERP credentials</h2>
      <p>The ERP-linked app may send credentials to its configured backend service for ERP requests. Users should review deployment configuration and avoid using the service on shared devices.</p>
      <h2>Analytics</h2>
      <p>If Google Analytics is configured, it may collect usage information described by Google's privacy practices. No analytics identifier is presented as guaranteed unless configured in the deployment.</p>
      <h2>Cookies and third parties</h2>
      <p>Cookies or local storage may be used for PWA behavior, preference settings, analytics, and ERP session handling. External services receive only the information needed for their respective functions.</p>
      <h2>Retention and security</h2>
      <p>Browser-stored values remain until removed by the user or browser. Security depends on HTTPS deployment, service configuration, and the user's own device security.</p>
      <h2>User choices</h2>
      <p>Users can clear browser storage or sign out from profile features. Do not enter ERP passwords or private codes on public or shared devices.</p>
    </ContentPage>
  );
}

function TermsPage() {
  return (
    <ContentPage title="Terms and Conditions" intro="Terms for using the KLU Student Utility Portal.">
      <h2>Acceptable use</h2><p>Use the website lawfully and for personal academic planning. Do not attempt unauthorized access, abuse services, or impersonate university systems.</p>
      <h2>Accuracy</h2><p>Calculators and educational tools provide estimates. University regulations and official records control.</p>
      <h2>User responsibilities</h2><p>Users are responsible for the accuracy of entered values and for securing their own ERP credentials and devices.</p>
      <h2>External services</h2><p>External links and services are not controlled by this website. Their availability and terms may change.</p>
      <h2>Availability and liability</h2><p>The service is provided without a guarantee of uninterrupted availability or a particular academic outcome. To the extent permitted by law, liability is limited for indirect or academic decisions made from estimates.</p>
    </ContentPage>
  );
}

function DisclaimerPage() {
  return (
    <ContentPage title="Disclaimer" intro="Important limitations and status of this independent website.">
      <p>This website is independent and is not an official KL University platform. It is not affiliated with, endorsed by, or authorized by KL University.</p>
      <p>The CGPA and SGPA calculator uses supplied credits and configurable grade points. It does not claim to be an official university result.</p>
      <p>The attendance calculator provides estimates. Actual attendance requirements depend on applicable university regulations, course rules, and condonation provisions.</p>
      <p>Timetable information must be verified against official ERP or university notices. ERP passwords must only be entered on the official university portal.</p>
    </ContentPage>
  );
}

export default function PublicPages() {
  const { pathname } = useLocation();
  let content;
  if (pathname === "/erp-guide") content = <ErpGuide />;
  else if (pathname === "/cgpa-calculator") content = <CgpaCalculator />;
  else if (pathname === "/attendance-calculator") content = <AttendanceCalculatorPage />;
  else if (pathname === "/student-resources") content = <ResourcesPage />;
  else if (pathname === "/student-resources/how-to-calculate-cgpa") content = <CgpaGuide />;
  else if (pathname === "/student-resources/how-to-calculate-attendance") content = <AttendanceGuide />;
  else if (pathname === "/student-resources/erp-access-guide") content = <ErpAccessGuide />;
  else if (pathname === "/about") content = <AboutPage />;
  else if (pathname === "/contact") content = <ContactPage />;
  else if (pathname === "/privacy-policy") content = <PrivacyPage />;
  else if (pathname === "/terms-and-conditions") content = <TermsPage />;
  else if (pathname === "/disclaimer") content = <DisclaimerPage />;
  else content = <ResourcesPage />;

  return (
    <PublicShell>
      <PublicMeta pathname={pathname} />
      {content}
    </PublicShell>
  );
}
