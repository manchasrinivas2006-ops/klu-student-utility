# KLU Student Utility Portal

KLU Student Utility Portal is an independent React/Vite web application for KL University students. It provides timetable and ERP-linked student features plus public academic tools and information.

> This project is not an official KL University website and is not affiliated with, endorsed by, or authorized by KL University.

## Purpose

The portal makes common student tasks easier to reach:

- View ERP-linked weekly timetables and course details.
- Check ERP-linked attendance and calculate safe attendance scenarios.
- View ERP-linked grades and internal assessment information.
- Estimate SGPA and CGPA from supplied credits and grade points.
- Open the official ERP with an independent access guide.
- Read short academic planning and resource guides.

## Existing features

- React PWA with offline app-shell caching.
- ERP login and timetable data flow through a configurable backend service.
- Attendance, grades, internals, outpass, handouts, exams, and timetable screens.
- Public attendance and CGPA calculators.
- ERP access guide.
- About, contact, privacy, terms, and disclaimer pages.
- Student resource guides.
- Browser local storage for preferences and cached academic records.
- Google Analytics integration when configured.

## KL LMS deadlines

Select **Connect KL LMS** at sign-in or on Today. The LMS uses the University ID and a separately entered LMS password. ERP sign-in still works if the LMS declines access.

The LMS panel follows both Academic period selectors immediately. A course must identify a matching year and semester in its Moodle name, for example `2026-2027 ODD SEMESTER` for `2026-27 · Odd Sem`. Courses with missing or ambiguous periods are hidden. Unavailable work and unverified submissions appear separately from the pending count.

The Vercel function in `api/lms.js` uses the KL Moodle mobile service and its calendar action timeline. The same handler runs in Vite dev and preview on localhost. Deploy the function together with the frontend over HTTPS. A static copy of `dist` alone cannot connect to Moodle.

The dashboard detects HA and ALM from activity names, displays deadlines in IST, and refreshes every five minutes while visible. If the timeline request fails, it tries the student's course assignments and quizzes. To limit load it checks up to 32 submission and attempt records per refresh, prioritizing upcoming deadlines. Unconfirmed activities appear separately. The timeline can omit activities without dates, closed quizzes and tasks whose instructors have not configured timeline events. Use **Open LMS** to check course pages or submit work.

The LMS password is used only for the token request. The app splits the session between an encrypted HttpOnly cookie and a device key, with an eight-hour expiry. Disconnect removes access on this device. No Moodle administrator token is needed. Run `node --test tests/lms.test.mjs` for simulated Moodle checks.

## Technology

- React 19
- React Router DOM 7
- Vite 7
- Vite PWA / Workbox
- Axios
- `react-head`
- Python FastAPI backend is used only where deployed separately by the project configuration; no backend source is included in this repository.

## Architecture

The frontend is in `src/`. Public and authenticated pages are route components. The authenticated timetable, attendance, grades, and related features call ERP backend endpoints configured in `src/config/api.js`.

Browser storage is used for credentials, preferences, cached records, and PWA state. ERP credentials are stored on the user's device as implemented in the existing storage utilities.

## Folder structure

```text
public/                 Static icons, images, robots.txt, sitemap.xml
scripts/                Build, SEO, asset, and version scripts
src/
  App.jsx               Routes and application providers
  main.jsx              React entry point
  config/api.js         ERP service endpoint configuration
  components/           Shared dialogs and controls
  contexts/             Sync state
  hooks/                Data and application hooks
  neo/pages/            Main authenticated and public pages
  neo/components/       Neo UI components
  neo/student-space/    Attendance and academic reports
  utils/                Storage, ERP, schedule, and grade utilities
```

## Requirements

- Node.js 20 or newer
- npm

## Local setup

```bash
git clone https://github.com/manchasrinivas2006-ops/klu-student-utility.git
cd TimeTablekl
npm install
npm run dev
```

Open `http://localhost:5173`.

## Development commands

```bash
npm run dev
npm run build
npm run preview
npm run lint
npm run optimize
npm run build:pwa
```

## Production build

```bash
npm run build
npm run preview
```

The build writes the deployable site to `dist/`. The build also generates public route HTML files and rewrites assets according to environment settings.

## Environment variables

Create a `.env` file only for values required by the deployment.

```text
VITE_FETCH_URL=https://your-erp-service.example/fetch-timetable
VITE_ATTENDANCE_URL=https://your-erp-service.example/fetch-attendance
VITE_CGPA_URL=https://your-erp-service.example/fetch-cgpa
VITE_CONTACT_EMAIL=your-verified-contact@example.com
VITE_GOOGLE_ANALYTICS_ID=G-XXXXXXXXXX
ASSET_HOST=https://assets.example.com
VERCEL_ENV=production
```

Additional backend endpoint variables are documented in `src/config/api.js`. It also supports alternate environment variable names for seating, registers, grades, internals, profile, outpass, handouts, and rooms.

Do not put private keys or passwords in `VITE_*` variables.

## ERP configuration

The official ERP address used by the ERP guide is `https://erp.kluniversity.in/`.

ERP data endpoints are configured through `src/config/api.js`. Leave endpoint variables unset to use the existing published service, or set a local/published service explicitly. The public website does not collect ERP passwords on public guide pages.

## Contact configuration

Set `VITE_CONTACT_EMAIL` to a verified contact address before deploying the contact form. With no configured address, the form clearly reports that a recipient is not configured and does not claim to send a message.

## SEO

The project includes canonical metadata, robots.txt, sitemap.xml, public route HTML generation, Open Graph metadata, and route-specific titles and descriptions.

Public routes include:

- `/erp-guide`
- `/cgpa-calculator`
- `/attendance-calculator`
- `/student-resources`
- `/about`
- `/contact`
- `/privacy-policy`
- `/terms-and-conditions`
- `/disclaimer`

## Deployment

The repository includes `vercel.json` for Vercel rewrites and cache headers. Deploy by connecting the repository to Vercel or by running a compatible static build:

```bash
npm run build
```

Upload or deploy `dist/` to the selected HTTPS host. Configure public rewrites so client routes serve the SPA or generated route HTML. Keep the existing cache and security headers where supported.

### Vercel deployment checklist

1. Push the repository to GitHub.
2. Sign in to Vercel and choose **Add New > Project**.
3. Import `manchasrinivas2006-ops/klu-student-utility`.
4. Confirm:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Output directory: `dist`
5. Add only the environment variables required for the deployment.
6. Deploy, then test the preview URL before adding a custom domain.
7. In **Domains**, add the custom domain and configure DNS at the registrar.
8. Enable HTTPS; Vercel provisions and renews the certificate.
9. Update the canonical domain in `index.html`, `scripts/seo-pages.js`, `public/robots.txt`, `public/sitemap.xml`, and `src/neo/pages/PublicPages.jsx` when changing from `klu-student.vercel.app`.
10. Redeploy after changing domains or SEO metadata.

## Advertising

The project does not include a publisher ID or AdSense verification code. After obtaining a legitimate publisher account, add only the provided verification script to `index.html` and configure ads.txt at the published domain. No ad placeholders are displayed as advertisements.

## Disclaimer

Attendance and grade calculations are estimates based on user-entered values and existing application logic. Timetable and university policy information must be verified against official KL University sources.
