import test from "node:test";
import assert from "node:assert/strict";
import { attendance, simulateAttendance, formatNumber } from "../src/neo/student-space/calculations.mjs";

test("exact targets do not require an extra class due to rounding", () => {
  assert.equal(attendance("3", "4", "80").needed, 1n);
  assert.equal(attendance("4", "5", "80").needed, 0n);
  assert.equal(attendance("7", "7", "87.5").misses, 1n);
  assert.equal(formatNumber(attendance("2", "3", "75").percentage), "66.67");
});

test("empty, invalid and zero counts are distinct", () => {
  assert.equal(attendance("", "10", "75"), null);
  assert.equal(attendance("11", "10", "75"), null);
  assert.equal(attendance("0", "0", "75").percentage, null);
  assert.equal(formatNumber(attendance("0", "10", "75").percentage), "0.00");
  assert.equal(simulateAttendance("11", "10", "75", "5", "0", "2"), null);
});

test("a missed class makes a perfect target impossible", () => {
  assert.equal(attendance("4", "5", "100").needed, null);
  assert.equal(attendance("5", "5", "100").onTarget, true);
});

test("simulation respects the remaining schedule", () => {
  assert.equal(attendance("6", "10", "75", "5").attainable, false);
  assert.equal(simulateAttendance("6", "10", "75", "6", "6", "0").onTarget, true);
  assert.equal(simulateAttendance("6", "10", "75", "6", "6", "1").beyondSchedule, true);
});
