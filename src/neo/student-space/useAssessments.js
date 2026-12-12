import { useCallback, useEffect, useState } from "react";
import { getCredentials } from "../../../utils/storage";
import { loadComponent, loadInternals, readComponent } from "../../utils/internals";

export function useAssessments(friend = null) {
  const student = friend || getCredentials();
  const id = student?.username;
  const year = friend?.academicYear || localStorage.getItem("academicYear");
  const semester = friend?.semester || localStorage.getItem("semester");
  const [state, setState] = useState({ courses: [], loading: true });
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion(v => v + 1), []);
  useEffect(() => {
    let active = true;
    async function read() {
      if (!id) { setState({ courses: [], loading: false }); return; }
      setState({ courses: [], loading: true });
      try {
        const list = await loadInternals({ friend, force: version > 0 });
        const courses = [];
        for (const course of list.courses) {
          const marks = [];
          for (const component of course.components) {
            if (!active) return;
            const reading = readComponent(await loadComponent(course.course_code, component.name, friend));
            const published = reading.state === "ok";
            marks.push({
              assessment_name: component.name,
              status: published ? "Published" : "Pending",
              obtained_marks: published ? reading.total : null,
              maximum_marks: reading.max, weightage: reading.weight,
              weighted_marks: published ? reading.weighted : null,
              question_marks: Object.fromEntries(reading.parts.map(part => [part.label, part.value])),
            });
          }
          courses.push({ code: course.course_code, name: course.course_name, marks });
          if (active) setState({ courses: [...courses], count: list.courses.length, loading: true });
        }
        if (active) setState({ courses, count: courses.length, loading: false, at: Date.now() });
      } catch (err) {
        if (active) setState(previous => ({ ...previous, loading: false, error: err.message }));
      }
    }
    read();
    return () => { active = false; };
  }, [id, year, semester, friend, version]);
  return { ...state, refresh };
}
