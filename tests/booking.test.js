
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const logic = require("../booking-logic.js");

function futureDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + m + "-" + day;
}

function sample(overrides = {}) {
  return {
    id: "TC-1",
    name: "Ravi Kumar",
    contact: "9876543210",
    service: "Computer Repair",
    date: futureDate(3),
    time: "10:00 AM - 11:00 AM",
    status: "Pending",
    ...overrides
  };
}

test("TC-01 required files exist", () => {
  ["index.html", "style.css", "app.js", "booking-logic.js"].forEach((f) => {
    assert.ok(fs.existsSync(path.join(__dirname, "..", f)), f + " missing");
  });
});

test("TC-02 valid booking has no errors", () => {
  assert.deepEqual(logic.validateBooking(sample()), []);
});

test("TC-03 empty name is rejected", () => {
  assert.ok(logic.validateBooking(sample({ name: "" })).length > 0);
});

test("TC-04 wrong contact number is rejected", () => {
  assert.ok(logic.validateBooking(sample({ contact: "12345" })).length > 0);
});

test("TC-05 fake calendar date is rejected", () => {
  assert.ok(logic.validateBooking(sample({ date: "2027-02-30" })).length > 0);
});

test("TC-06 past date is rejected", () => {
  assert.ok(logic.validateBooking(sample({ date: "2020-01-01" })).length > 0);
});

test("TC-07 booking IDs are unique", () => {
  const a = logic.generateBookingId(1000, 0.1);
  const b = logic.generateBookingId(1000, 0.5);
  assert.ok(a.startsWith("TC-"));
  assert.notEqual(a, b);
});

test("TC-08 duplicate active slot is blocked", () => {
  const existing = [sample()];
  assert.equal(logic.isDuplicateBooking(existing, sample({ id: "TC-2" })), true);
});

test("TC-09 cancelled slot can be booked again", () => {
  const existing = [sample({ status: "Cancelled" })];
  assert.equal(logic.isDuplicateBooking(existing, sample({ id: "TC-2" })), false);
});

test("TC-10 Pending can become Confirmed", () => {
  assert.equal(logic.changeStatus(sample(), "Confirmed").status, "Confirmed");
});

test("TC-11 Completed cannot go back to Pending", () => {
  assert.throws(() => logic.changeStatus(sample({ status: "Completed" }), "Pending"));
});

test("TC-12 booking can be cancelled", () => {
  assert.equal(logic.changeStatus(sample(), "Cancelled").status, "Cancelled");
});

test("TC-13 booking can be updated", () => {
  const result = logic.updateBooking([sample()], "TC-1", { name: "Anil Kumar" });
  assert.equal(result[0].name, "Anil Kumar");
});

test("TC-14 app saves data in localStorage", () => {
  const code = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  assert.ok(code.includes("localStorage"));
});
