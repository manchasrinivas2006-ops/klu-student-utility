import { summarizeAttendance } from "./calculations.mjs";
import { attendancePolicy } from "./attendance-policy.mjs";
import { readProfile } from "../../utils/profileCache";
import { getCredentials } from "../../../utils/storage";

export function academicReport(rows, target, friend) {
  const profile = readProfile((friend || getCredentials())?.username);
  const policy = attendancePolicy(profile);
  const data = {
    academic_year: friend?.academicYear || localStorage.getItem("academicYear"),
    semester: friend?.semester || localStorage.getItem("semester"),
    attendance: (rows || []).map(row => ({
      course_code: String(row.course_code ?? row.Coursecode ?? ""),
      course_name: row.course_name ?? row.Coursedesc,
      component: row.type ?? row.Ltps, section: row.section ?? row.Section,
      attended: row.attended ?? row["Total Attended"], conducted: row.conducted ?? row["Total Conducted"],
      absent: row.absent ?? row["Total Absent"], tcbr: row.tcbr ?? row.Tcbr,
      reported_percentage: row.percentage ?? row.Percentage,
    })).filter(row => row.course_code),
  };
  return { data, policy, profile, summary: summarizeAttendance(data, String(target), policy) };
}
