const terms = {
  odd: /\bodd(?:sem(?:ester)?)?\b/i,
  even: /\beven(?:sem(?:ester)?)?\b/i,
  summer: /\bsummer(?:term|sem(?:ester)?)?\b/i,
  term3: /\b(?:term[ -]*(?:3|iii)|(?:3rd|third|iii)[ -]*term)\b/i,
};

export function validPeriod(year, semester) {
  return typeof year === "string" && /^20\d{2}-\d{2}$/.test(year) &&
    year.endsWith(String(Number(year.slice(0, 4)) + 1).slice(-2)) &&
    typeof semester === "string" && Object.hasOwn(terms, semester);
}

// Course names carry the academic period in KL LMS. A deadline alone can't
// distinguish semesters, especially for extensions and summer courses.
export function coursePeriod(course) {
  const label = [course?.shortname, course?.fullname, course?.displayname]
    .filter(Boolean).join(" ").replace(/[_–—−]/g, "-");
  const years = new Set();
  for (const [, start, end] of label.matchAll(/\b(20\d{2})\s*[-/]\s*(\d{4}|\d{2})\b/g)) {
    if (end.length === 4 && Number(end) !== Number(start) + 1) return null;
    years.add(start + "-" + end.slice(-2));
  }
  const matches = Object.keys(terms).filter(term => terms[term].test(label));
  const [academicYear] = years;
  if (years.size !== 1 || matches.length !== 1 || !validPeriod(academicYear, matches[0])) return null;
  return { academicYear, semester: matches[0] };
}
