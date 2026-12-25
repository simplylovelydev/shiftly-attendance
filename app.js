const $ = (selector) => document.querySelector(selector);
const KEY = "shiftly-attendance-v1";
const today = dateKey(new Date());

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

const starterData = {
  employees: [
    { id: "emp-1", name: "Olivia Chen", role: "Store Manager", email: "olivia@example.com", phone: "(555) 014-2210" },
    { id: "emp-2", name: "Noah Williams", role: "Barista", email: "noah@example.com", phone: "(555) 014-2255" },
    { id: "emp-3", name: "Mia Patel", role: "Sales Associate", email: "mia@example.com", phone: "(555) 014-2291" },
    { id: "emp-4", name: "Ethan Brooks", role: "Cashier", email: "ethan@example.com", phone: "(555) 014-2238" }
  ],
  shifts: [
    { id: "shift-1", name: "Opening shift", start: "08:00", end: "14:00", employeeId: "emp-1", date: today },
    { id: "shift-2", name: "Morning shift", start: "09:00", end: "15:00", employeeId: "emp-2", date: today },
    { id: "shift-3", name: "Afternoon shift", start: "13:00", end: "19:00", employeeId: "emp-3", date: today },
    { id: "shift-4", name: "Closing shift", start: "15:00", end: "21:00", employeeId: "emp-4", date: today }
  ],
  attendance: [
    { employeeId: "emp-1", date: today, status: "Present", time: "08:02" },
    { employeeId: "emp-2", date: today, status: "Present", time: "08:57" },
    { employeeId: "emp-3", date: today, status: "Late", time: "13:12" },
    { employeeId: "emp-4", date: today, status: "Absent", time: "" }
  ]
};

function loadData() {
  try {
    const saved = localStorage.getItem(KEY);
    const data = saved ? JSON.parse(saved) : JSON.parse(JSON.stringify(starterData));
    if (!Array.isArray(data.employees) || !Array.isArray(data.shifts) || !Array.isArray(data.attendance)) throw new Error("Saved data is invalid.");
    return data;
  } catch (error) {
    console.error("Could not load saved data:", error);
    return JSON.parse(JSON.stringify(starterData));
  }
}

let data = loadData();
let toastTimer;

function saveData() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Could not save data:", error);
    toast("Could not save changes in this browser.");
  }
}

function safe(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function showDate(value, options = { month: "short", day: "numeric", year: "numeric" }) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, options);
}

function showTime(value) {
  if (!value) return "—";
  const [hour, minute] = value.split(":").map(Number);
  return new Date(2000, 0, 1, hour, minute).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

const employee = (id) => data.employees.find((person) => person.id === id);
const record = (id, date) => data.attendance.find((item) => item.employeeId === id && item.date === date);
const shift = (id, date) => data.shifts.find((item) => item.employeeId === id && item.date === date);

function employeeHtml(person) {
  const initials = person.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  const color = [...person.name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 5;
  return `<div class="employee-cell"><span class="employee-avatar ${color ? `color-${color}` : ""}">${safe(initials)}</span><span><strong>${safe(person.name)}</strong><small>${safe(person.role)}</small></span></div>`;
}

function statusBadge(status) {
  const className = status ? `badge-${status.toLowerCase()}` : "badge-not-marked";
  return `<span class="badge ${className}">${safe(status || "Not marked")}</span>`;
}

function renderDashboard() {
  const present = data.employees.filter((person) => record(person.id, today)?.status === "Present").length;
  const absent = data.employees.filter((person) => record(person.id, today)?.status === "Absent").length;
  $("#employee-count").textContent = data.employees.length;
  $("#present-count").textContent = present;
  $("#absent-count").textContent = absent;
  $("#shift-count").textContent = data.shifts.filter((item) => item.date === today).length;
  $("#present-note").textContent = `${data.employees.length ? Math.round(present / data.employees.length * 100) : 0}% of your team`;
  $("#welcome-date").textContent = showDate(today, { weekday: "long", month: "long", day: "numeric" }).toUpperCase();
  $("#header-date").textContent = showDate(today);

  $("#dashboard-attendance").innerHTML = data.employees.map((person) => {
    const check = record(person.id, today);
    const work = shift(person.id, today);
    return `<tr><td>${employeeHtml(person)}</td><td>${work ? `${showTime(work.start)} – ${showTime(work.end)}` : "—"}</td><td>${showTime(check?.time)}</td><td>${statusBadge(check?.status)}</td></tr>`;
  }).join("");
  $("#dashboard-empty").classList.toggle("hidden", data.employees.length > 0);

  const shifts = data.shifts.filter((item) => item.date === today);
  const colors = ["", "color-green", "color-orange", "color-blue"];
  $("#dashboard-shifts").innerHTML = shifts.slice(0, 5).map((item, index) => {
    return `<div class="shift-item"><span class="shift-color ${colors[index % 4]}"></span><div class="shift-info"><strong>${safe(item.name)}</strong><small>${safe(employee(item.employeeId)?.name || "Unassigned")}</small></div><span class="shift-time">${showTime(item.start)} – ${showTime(item.end)}</span></div>`;
  }).join("");
  $("#shifts-empty").classList.toggle("hidden", shifts.length > 0);
}

function renderEmployees() {
  const query = $("#employee-search").value.trim().toLowerCase();
  const people = data.employees.filter((person) =>
    [person.name, person.role, person.email, person.phone].some((value) => value.toLowerCase().includes(query))
  );
  $("#employee-list-count").textContent = data.employees.length;
  $("#employee-table").innerHTML = people.map((person) =>
    `<tr><td>${employeeHtml(person)}</td><td>${safe(person.role)}</td><td>${safe(person.email)}</td><td>${safe(person.phone || "—")}</td><td><button class="icon-delete" data-delete-employee="${safe(person.id)}" aria-label="Remove ${safe(person.name)}">×</button></td></tr>`
  ).join("");
  $("#employees-empty").classList.toggle("hidden", people.length > 0);
}

function renderAttendance() {
  const date = $("#attendance-date").value || today;
  const total = (status) => data.employees.filter((person) => record(person.id, date)?.status === status).length;
  $("#attendance-summary").innerHTML = ["Present", "Late", "Absent"]
    .map((label) => `<div class="summary-card"><span>${label}</span><strong>${total(label)}</strong></div>`).join("");

  const options = [["", "Not marked"], ["Present", "Present"], ["Late", "Late"], ["Absent", "Absent"]];
  $("#attendance-table").innerHTML = data.employees.map((person) => {
    const check = record(person.id, date);
    const work = shift(person.id, date);
    const selected = check?.status || "";
    const choices = options.map(([value, label]) =>
      `<option value="${value}" ${selected === value ? "selected" : ""}>${label}</option>`
    ).join("");
    return `<tr><td>${employeeHtml(person)}</td><td>${work ? `${showTime(work.start)} – ${showTime(work.end)}` : "No shift"}</td><td><input class="time-input" type="time" value="${safe(check?.time || "")}" data-time-for="${safe(person.id)}" aria-label="Check-in time for ${safe(person.name)}"></td><td><select class="attendance-select ${selected ? `status-${selected.toLowerCase()}` : ""}" data-status-for="${safe(person.id)}" aria-label="Attendance status for ${safe(person.name)}">${choices}</select></td></tr>`;
  }).join("");
  $("#attendance-empty").classList.toggle("hidden", data.employees.length > 0);
}

function renderShifts() {
  const date = $("#shift-date-filter").value;
  const shifts = data.shifts.filter((item) => !date || item.date === date)
    .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
  const totals = [
    ["Shifts today", data.shifts.filter((item) => item.date === today).length],
    ["Upcoming shifts", data.shifts.filter((item) => item.date > today).length],
    ["Total scheduled", data.shifts.length]
  ];
  $("#shift-list-count").textContent = shifts.length;
  $("#shift-summary").innerHTML = totals.map(([label, count]) =>
    `<div class="summary-card"><span>${label}</span><strong>${count}</strong></div>`
  ).join("");
  $("#shift-table").innerHTML = shifts.map((item) => {
    const person = employee(item.employeeId);
    return `<tr><td><strong>${safe(item.name)}</strong></td><td>${showDate(item.date)}</td><td>${showTime(item.start)} – ${showTime(item.end)}</td><td>${person ? employeeHtml(person) : "Unassigned"}</td><td><button class="icon-delete" data-delete-shift="${safe(item.id)}" aria-label="Remove ${safe(item.name)}">×</button></td></tr>`;
  }).join("");
  $("#shift-empty").classList.toggle("hidden", shifts.length > 0);
}

function render() {
  renderDashboard();
  renderEmployees();
  renderAttendance();
  renderShifts();
}

function showView(name) {
  document.querySelectorAll(".page-view").forEach((page) => page.classList.toggle("active", page.id === `${name}-view`));
  document.querySelectorAll(".nav-link").forEach((button) => button.classList.toggle("active", button.dataset.view === name));
  $("#current-crumb").textContent = { dashboard: "Overview", employees: "Employees", attendance: "Attendance", shifts: "Shifts" }[name];
}

function toast(message) {
  const box = $("#toast");
  box.textContent = message;
  box.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove("show"), 2600);
}

function getOrAddRecord(employeeId, date) {
  let item = record(employeeId, date);
  if (!item) {
    item = { employeeId, date, status: "", time: "" };
    data.attendance.push(item);
  }
  return item;
}

function newId(prefix) {
  return `${prefix}-${Date.now()}`;
}

$("#attendance-date").value = today;
$("#shift-date-filter").value = "";
render();

document.querySelectorAll(".nav-link, [data-open-view]").forEach((button) => {
  button.addEventListener("click", () => showView(button.dataset.view || button.dataset.openView));
});
$("#employee-search").addEventListener("input", renderEmployees);
$("#attendance-date").addEventListener("change", renderAttendance);
$("#shift-date-filter").addEventListener("change", renderShifts);

const employeeDialog = $("#employee-dialog");
const shiftDialog = $("#shift-dialog");
$("#add-employee-button").addEventListener("click", () => employeeDialog.showModal());

$("#add-shift-button").addEventListener("click", () => {
  if (!data.employees.length) {
    toast("Add an employee before creating a shift.");
    return showView("employees");
  }
  $("#shift-employee-select").innerHTML = data.employees
    .map((person) => `<option value="${safe(person.id)}">${safe(person.name)}</option>`).join("");
  $("#shift-form").elements.date.value = $("#shift-date-filter").value || today;
  shiftDialog.showModal();
});

document.querySelectorAll(".modal-close, .cancel-button").forEach((button) => {
  button.addEventListener("click", () => button.closest("dialog").close());
});

$("#employee-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const fields = new FormData(form);
  data.employees.push({
    id: newId("emp"), name: fields.get("name").trim(), role: fields.get("role").trim(),
    email: fields.get("email").trim(), phone: fields.get("phone").trim()
  });
  saveData();
  form.reset();
  employeeDialog.close();
  render();
  toast("Employee added to your team.");
});

$("#shift-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const fields = new FormData(form);
  const { start, end, date, employeeId } = Object.fromEntries(new FormData(form));
  if (end <= start) return toast("Shift end time must be after the start time.");
  const overlap = data.shifts.some((item) => item.employeeId === employeeId && item.date === date && start < item.end && end > item.start);
  if (overlap) return toast("This employee already has an overlapping shift.");
  data.shifts.push({ id: newId("shift"), name: fields.get("name").trim(), start, end, date, employeeId });
  saveData();
  form.reset();
  shiftDialog.close();
  render();
  toast("Shift added to the schedule.");
});

$("#attendance-table").addEventListener("change", (event) => {
  const employeeId = event.target.dataset.statusFor || event.target.dataset.timeFor;
  if (!employeeId) return;
  const item = getOrAddRecord(employeeId, $("#attendance-date").value || today);
  if (event.target.dataset.statusFor) {
    item.status = event.target.value;
    if (item.status === "Present" && !item.time) {
      const now = new Date();
      item.time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    }
    if (!item.status) data.attendance = data.attendance.filter((entry) => entry !== item);
  } else item.time = event.target.value;
  saveData();
  render();
  toast("Attendance updated.");
});

$("#employee-table").addEventListener("click", (event) => {
  const button = event.target.closest("[data-delete-employee]");
  const person = button && employee(button.dataset.deleteEmployee);
  if (!person || !confirm(`Remove ${person.name} and their shifts and attendance?`)) return;
  data.employees = data.employees.filter((item) => item.id !== person.id);
  data.shifts = data.shifts.filter((item) => item.employeeId !== person.id);
  data.attendance = data.attendance.filter((item) => item.employeeId !== person.id);
  saveData();
  render();
  toast("Employee removed.");
});

$("#shift-table").addEventListener("click", (event) => {
  const button = event.target.closest("[data-delete-shift]");
  if (!button) return;
  data.shifts = data.shifts.filter((item) => item.id !== button.dataset.deleteShift);
  saveData();
  render();
  toast("Shift removed.");
});

window.addEventListener("storage", (event) => {
  if (event.key === KEY) {
    data = loadData();
    render();
    toast("Data updated in another tab.");
  }
});
