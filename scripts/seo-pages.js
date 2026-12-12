// Runs after `vite build`. The app is one page (index.html), so Google used to see the home page's
// title and canonical on every address and treated them all as copies of the home page.
// This writes a real HTML file for each public page with its own title, description and canonical,
// and vercel.json serves it at that address. The same app bundle boots from every file.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const SITE = "https://klu-student.vercel.app";

const PAGES = [
  {
    file: "kl-attendance-calculator.html",
    path: "/kl-attendance-calculator",
    title: "KL Attendance Calculator 2026 | KL University ERP %, Sick Days & Weighted Average",
    description:
      "Free KL University attendance calculator: exact ERP percentage with LTPS weighting, TCBR support, weighted average and a sick-day planner. Check how many classes you can miss.",
    keywords:
      "KL Calculator, KL University attendance calculator, KL attendance calculator, attendance percentage, KL ERP, weighted average calculator",
    heading: "KL Attendance Calculator",
    intro:
      "Free KL University attendance calculator: your exact ERP percentage with LTPS weighting and TCBR support, a weighted average, and a sick-day planner that shows how many classes you can miss. No sign-up needed. This page needs JavaScript to run.",
  },
  {
    file: "erp-guide.html", path: "/erp-guide",
    title: "KLU ERP Guide | Official ERP Access & Student Information",
    description: "Independent guide to accessing and using the KL University official ERP portal safely.",
    keywords: "KLU ERP, KL University ERP, KLU ERP guide",
    heading: "KLU ERP Guide",
    intro: "Independent instructions for accessing and using the official KL University ERP portal safely.",
  },
  {
    file: "cgpa-calculator.html", path: "/cgpa-calculator",
    title: "KLU CGPA Calculator | Calculate SGPA and CGPA",
    description: "Calculate SGPA and CGPA with course credits and grade points using an independent student tool.",
    keywords: "KLU CGPA Calculator, KL University CGPA Calculator, KLU SGPA Calculator",
    heading: "KLU CGPA / SGPA Calculator",
    intro: "Enter course credits and grade points for an estimated SGPA and optional cumulative CGPA.",
  },
  {
    file: "attendance-calculator.html", path: "/attendance-calculator",
    title: "KLU Attendance Calculator | Required Classes & Maximum Absences",
    description: "Calculate attendance percentage, additional classes required, and maximum classes that may be missed.",
    keywords: "KLU Attendance Calculator, KL University Attendance Calculator",
    heading: "KLU Attendance Calculator",
    intro: "Calculate attendance percentage and future-class planning estimates based on your supplied numbers.",
  },
  {
    file: "student-resources.html", path: "/student-resources",
    title: "KL University Student Resources | Academic Guides",
    description: "Useful academic planning, attendance, CGPA, and ERP guides for KL University students.",
    keywords: "KL University Student Resources, KLU Academic Tools",
    heading: "KL University Student Resources",
    intro: "Original guides for timetable use, ERP access, attendance calculations, and academic planning.",
  },
  {
    file: "how-to-calculate-cgpa.html", path: "/student-resources/how-to-calculate-cgpa",
    title: "How to Calculate CGPA | KL University Guide",
    description: "Understand credit-weighted SGPA and CGPA calculations with examples.",
    keywords: "KLU CGPA, how to calculate CGPA",
    heading: "How to Calculate CGPA",
    intro: "Learn the credit-weighted formula and use the independent CGPA calculator.",
  },
  {
    file: "how-to-calculate-attendance.html", path: "/student-resources/how-to-calculate-attendance",
    title: "How to Calculate Attendance Percentage | KLU Guide",
    description: "Learn attendance percentage and required-class formulas.",
    keywords: "KLU attendance percentage, attendance calculation",
    heading: "How to Calculate Attendance Percentage",
    intro: "Use current and future class counts to estimate attendance and planning requirements.",
  },
  {
    file: "erp-access-guide.html", path: "/student-resources/erp-access-guide",
    title: "How to Access the KLU ERP Portal",
    description: "A safe guide to opening the official KL University ERP portal.",
    keywords: "KLU ERP access, KL University ERP",
    heading: "How to Access the KLU ERP Portal",
    intro: "Follow safe steps to open the official ERP and avoid third-party credential pages.",
  },
  {
    file: "about.html", path: "/about", title: "About KLU Student Utility Portal",
    description: "Learn about the independent student utility website and its tools.",
    keywords: "KLU Student Utility Portal",
    heading: "About KLU Student Utility Portal",
    intro: "An independent academic utility website for KL University students.",
  },
  {
    file: "contact.html", path: "/contact", title: "Contact KLU Student Utility Portal",
    description: "Contact the independent KLU Student Utility Portal.",
    keywords: "contact KLU Student Utility",
    heading: "Contact KLU Student Utility Portal",
    intro: "Send feedback or report an issue. Do not submit ERP passwords or private records.",
  },
  {
    file: "privacy-policy.html", path: "/privacy-policy", title: "Privacy Policy | KLU Student Utility Portal",
    description: "Privacy practices for the independent KLU Student Utility Portal.",
    keywords: "privacy policy",
    heading: "Privacy Policy",
    intro: "Information about browser storage, ERP-linked features, analytics, and user choices.",
  },
  {
    file: "terms-and-conditions.html", path: "/terms-and-conditions",
    title: "Terms and Conditions | KLU Student Utility Portal",
    description: "Terms for using the independent KLU Student Utility Portal.",
    keywords: "terms and conditions",
    heading: "Terms and Conditions",
    intro: "Acceptable use, accuracy limitations, responsibilities, and availability terms.",
  },
  {
    file: "disclaimer.html", path: "/disclaimer",
    title: "Disclaimer | KLU Student Utility Portal",
    description: "Unofficial status and calculation limitations for the student utility portal.",
    keywords: "KLU Student Utility disclaimer",
    heading: "Disclaimer",
    intro: "Important limits and the independent status of this website.",
  },
];

const escape = (text) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function replaceTag(html, pattern, tag, label) {
  if (!pattern.test(html)) throw new Error(`seo-pages: could not find ${label} in dist/index.html`);
  return html.replace(pattern, tag);
}

const meta = (html, attr, name, content) =>
  replaceTag(html, new RegExp(`<meta[^>]*${attr}="${name}"[^>]*>`, "i"), `<meta ${attr}="${name}" content="${escape(content)}" />`, `${attr}="${name}"`);

const source = join(dist, "index.html");
if (!existsSync(source)) throw new Error("seo-pages: dist/index.html is missing. Run vite build first.");
const base = readFileSync(source, "utf8");

PAGES.forEach((page) => {
  const url = `${SITE}${page.path}`;
  let html = base;

  html = replaceTag(html, /<title>[\s\S]*?<\/title>/i, `<title>${escape(page.title)}</title>`, "<title>");
  html = meta(html, "name", "description", page.description);
  html = meta(html, "name", "keywords", page.keywords);
  html = replaceTag(html, /<link[^>]*rel="canonical"[^>]*>/i, `<link rel="canonical" href="${url}" />`, "canonical link");
  html = meta(html, "property", "og:title", page.title);
  html = meta(html, "property", "og:description", page.description);
  html = meta(html, "property", "og:url", url);
  html = meta(html, "name", "twitter:title", page.title);
  html = meta(html, "name", "twitter:description", page.description);
  if (!/<meta[^>]*property="og:image"/i.test(html)) {
    html = html.replace(/<\/head>/i, `<meta property="og:image" content="${SITE}/maskable_icon_x512.png" />\n<meta name="twitter:image" content="${SITE}/maskable_icon_x512.png" />\n</head>`);
  }
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": page.title,
    "description": page.description,
    "url": url,
    "isPartOf": {
      "@type": "WebSite",
      "name": "KLU Student Utility Portal",
      "url": SITE
    },
    "inLanguage": "en-IN"
  };
  html = html.replace(
    /<\/head>/i,
    `<script type="application/ld+json">${JSON.stringify(structuredData)}</script>\n</head>`
  );
  // what a crawler reads before the app runs: this page's own text, not the home page's
  html = replaceTag(
    html,
    /<noscript>[\s\S]*?<\/noscript>/i,
    `<noscript><main style="font-family: sans-serif; color: #f5f7f8; padding: 32px 20px; max-width: 640px; margin: 0 auto;"><h1>${escape(page.heading)}</h1><p>${escape(page.intro)}</p><p><a href="${SITE}/" style="color: #f5f7f8;">KL ST — Attendance &amp; Timetable</a></p></main></noscript>`,
    "<noscript>"
  );

  writeFileSync(join(dist, page.file), html);
  console.log(`seo-pages: wrote dist/${page.file} (${url})`);
});
