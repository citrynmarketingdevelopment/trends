// Local design fixtures. Refreshing the page starts a new review session.
const staffAccounts = [
  { id: "maya", name: "Maya Torres", role: "Shop manager", departments: ["repair", "paint", "detail"], intake: true, manage: true, release: true, phone: "(661) 555-0101", email: "maya@example.com" },
  { id: "eli", name: "Eli Ramos", role: "Paint technician", departments: ["paint"], phone: "(661) 555-0102", email: "eli@example.com" },
  { id: "alex", name: "Alex Morgan", role: "Front desk", departments: [], intake: true, phone: "(661) 555-0103" }
];
const departments = {
  repair: { name: "Repair", limit: 300, tasks: ["Inspect the repair area", "Complete panel work", "Check fit and finish"] },
  paint: { name: "Paint", limit: 240, tasks: ["Prepare the surface", "Match and apply color", "Inspect the finish"] },
  detail: { name: "Detail", limit: 120, tasks: ["Clean the exterior", "Clean the interior", "Inspect the vehicle"] }
};
const presets = {
  full: { name: "Full collision repair", version: 2, route: ["repair", "paint", "detail"] },
  refinish: { name: "Paint & detail", version: 1, route: ["paint", "detail"] },
  paint: { name: "Paint only", version: 1, route: ["paint"] },
  repair: { name: "Repair only", version: 1, route: ["repair"] }
};
const laneNames = { queued: "Queued", progress: "In progress", hold: "On hold", done: "Handed off" };
const lifeNames = { unrouted: "Awaiting Workflow", production: "In Production", review: "Awaiting Final Release", ready: "Ready for Pickup", delivered: "Delivered" };
const launchTime = Date.now();
const sampleTime = Date.UTC(2026, 11, 1, 18, 35);
const minute = 60_000;
const shiftStart = Date.UTC(2026, 11, 1, 16);
const clockLabel = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles" });
const dayLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "America/Los_Angeles" });
const samplePhotos = {
  finish: { url: "images/paint-finish.webp", alt: "Spray finish being applied to a red door", label: "Door refinishing" },
  frame: { url: "images/body-structure.webp", alt: "Body alignment being checked on the frame rack", label: "Body alignment reference" }
};
function shopNow() { return sampleTime + Date.now() - launchTime; }
function makeVisit(dept) {
  return { dept, state: "upcoming", entered: null, ended: null, lastBy: "", holds: [], tasks: departments[dept].tasks.map(title => ({ title, done: false })) };
}
function addEvent(order, text, who, time = shopNow()) {
  order.events.push({ text, who, time });
  order.version++;
}
function attachRoute(order, key, who, time = shopNow()) {
  const preset = presets[key];
  if (!preset || order.life !== "unrouted") return;
  order.route = preset.route.map(makeVisit);
  order.routeName = preset.name;
  order.revisions.push({ preset: key, version: preset.version, departments: [...preset.route] });
  Object.assign(order.route[0], { state: "queued", entered: time, lastBy: who });
  order.life = "production";
  addEvent(order, "Attached " + preset.name + " · " + departments[order.route[0].dept].name + " queued", who, time);
}
function createRepair(id, contact, who, time) {
  const order = {
    id, vin: contact.vin, vehicle: contact.vehicle || "Vehicle ending " + contact.vin.slice(-6),
    customer: contact.customer, phone: contact.phone, email: contact.email || "", consent: contact.consent || "",
    opened: time, life: "unrouted", route: [], routeName: "", revisions: [{ preset: null, departments: [] }], version: 0,
    review: "", events: []
  };
  addEvent(order, "Vehicle checked in", who, time);
  if (order.consent) addEvent(order, order.consent === "granted" ? "Verbal permission recorded for repair texts" : "Customer declined repair texts", who, time);
  if (contact.preset) attachRoute(order, contact.preset, who, time);
  return order;
}
function activeVisit(order) {
  return order.route.find(v => ["queued", "progress", "hold"].includes(v.state));
}
function departmentVisits(order, dept) {
  return order.route.filter(v => v.dept === dept && (["queued","progress","hold"].includes(v.state) || (v.state === "done" && v.ended >= shiftStart)))
    .map(visit => ({order,visit}));
}
function destinationName(order, visit) {
  const destination = visit.state === "done" ? visit.sentTo : order.route[order.route.indexOf(visit) + 1]?.dept;
  return departments[destination]?.name || "Final release review";
}
function timeSpan(ms) {
  const mins = Math.max(0, Math.floor(ms / minute));
  if (mins < 60) return mins + "m";
  const remainder = mins % 60;
  return Math.floor(mins / 60) + "h" + (remainder ? " " + remainder + "m" : "");
}
// Example December shop calendar, 08:00–17:00 Pacific on weekdays.
function shopHoursBetween(start, end) {
  const day = 24 * 60 * minute;
  let total = 0;
  for (let date = Math.floor((start - 8 * 60 * minute) / day) * day; date < end; date += day) {
    const weekday = new Date(date).getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    total += Math.max(0, Math.min(end, date + 25 * 60 * minute) - Math.max(start, date + 16 * 60 * minute));
  }
  return total;
}
function visitTimes(visit) {
  const end = visit.ended ?? shopNow();
  const shop = shopHoursBetween(visit.entered, end);
  let held = 0, shopHold = 0;
  for (const hold of visit.holds) {
    held += (hold.end ?? end) - hold.start;
    shopHold += shopHoursBetween(hold.start, hold.end ?? end);
  }
  return { elapsed: end - visit.entered, shop, held, overdue: Math.max(0, shop - shopHold - departments[visit.dept].limit * minute) };
}
function jobTitle(visit) { return visit.job || departments[visit.dept].name + " work"; }

// A specimen row names its active visit (or lifecycle), age in minutes, completed tasks and last actor.
const seededRepairs = [
  { id: 2156, vehicle: "2022 Honda Accord", customer: "Sam Reed", preset: "full", dept: "paint", state: "queued", age: 48, job: "Refinish front bumper", who: "Ari Cole" },
  { id: 2154, vehicle: "2021 Ford F-150", customer: "Morgan Bell", preset: "full", dept: "paint", state: "queued", age: 32, job: "Blend passenger-side doors", who: "Jo King" },
  { id: 2152, vehicle: "2020 Lexus ES 350", customer: "Jordan Lee", preset: "refinish", dept: "paint", state: "queued", age: 18, job: "Match rear quarter color", who: "Alex Morgan" },
  { id: 2142, vehicle: "2023 Mazda CX-5", customer: "Casey Lane", preset: "full", dept: "paint", state: "progress", age: 142, tasks: 2, job: "Refinish rear door", who: "Eli Ramos", photo: "finish" },
  { id: 2147, vehicle: "2020 Toyota Camry", customer: "Devon West", preset: "paint", dept: "paint", state: "progress", age: 85, tasks: 1, job: "Blend left fender", who: "Maya Torres" },
  { id: 2144, vehicle: "2019 Subaru Outback", customer: "Parker Dale", preset: "full", dept: "paint", state: "hold", age: 1190, tasks: 1, job: "Match quarter-panel finish", who: "Eli Ramos", reason: "Waiting for color approval" },
  { id: 2140, vehicle: "2022 BMW 330i", customer: "Jamie Wells", preset: "refinish", dept: "detail", state: "progress", age: 40, tasks: 1, job: "Clean and inspect exterior", who: "Nia Cruz" },
  { id: 2137, vehicle: "2021 Kia Telluride", customer: "Riley Moss", preset: "paint", state: "review", age: 62, who: "Eli Ramos" },
  { id: 2155, vehicle: "2023 Tesla Model 3", customer: "Taylor Park", preset: "full", dept: "repair", state: "queued", age: 76, job: "Inspect rear structure", who: "Alex Morgan" },
  { id: 2146, vehicle: "2020 Chevrolet Tahoe", customer: "Harper Wood", preset: "full", dept: "repair", state: "progress", age: 1850, tasks: 1, job: "Align front structure", who: "Jo King", photo: "frame" },
  { id: 2141, vehicle: "2022 Nissan Altima", customer: "Avery Lake", preset: "repair", dept: "repair", state: "hold", age: 105, job: "Replace bumper support", who: "Ari Cole", reason: "Bumper bracket on order" },
  { id: 2135, vehicle: "2019 Audi Q5", customer: "Sky Allen", preset: "repair", state: "ready", age: 25, who: "Maya Torres" },
  { id: 2157, vehicle: "2021 Hyundai Tucson", customer: "Robin Hart", state: "unrouted", age: 12, who: "Alex Morgan" },
  { id: 2158, vehicle: "2024 Honda Civic", customer: "Drew Ford", state: "unrouted", age: 6, who: "Alex Morgan" }
];
function exampleVIN(n) { return "1HGCM8263DA" + String(n).padStart(6, "0"); }
function seedRepair(row, index) {
  const entered = sampleTime - row.age * minute;
  const route = row.preset ? presets[row.preset].route : [];
  const current = row.dept ? route.indexOf(row.dept) : route.length;
  const opened = entered - current * 110 * minute;
  const contact = { ...row, vin: exampleVIN(row.id), phone: "(661) 555-" + String(110 + index).padStart(4, "0"), consent: index % 3 !== 0 ? "granted" : "" };
  const order = createRepair(row.id, contact, "Alex Morgan", opened);
  for (let i = 0; i < current; i++) {
    const visit = order.route[i];
    const ended = opened + (i + 1) * 110 * minute;
    Object.assign(visit, { entered: ended - 110 * minute, ended, state: "done", sentTo: route[i + 1] || "release", lastBy: visit.dept === "paint" ? "Eli Ramos" : "Jo King" });
    for (const task of visit.tasks) task.done = true;
    addEvent(order, departments[visit.dept].name + " completed", visit.lastBy, ended);
  }
  if (row.dept) {
    const visit = order.route[current];
    Object.assign(visit, { entered, state: row.state, lastBy: row.who });
    visit.job = row.job;
    visit.tasks.forEach((task, i) => { task.done = i < (row.tasks || 0); });
    addEvent(order, departments[row.dept].name + " queued", row.who, entered);
    if (row.state !== "queued") addEvent(order, departments[row.dept].name + " started", row.who, entered + minute);
    if (row.photo) {
      Object.assign(visit, { photo: row.photo, photoBy: row.who, photoTime: entered + 2 * minute });
      addEvent(order, departments[row.dept].name + " photo added", row.who, visit.photoTime);
    }
    if (row.reason) {
      visit.prior = "progress";
      visit.holds.push({ reason: row.reason, start: sampleTime - 43 * minute, end: null });
      addEvent(order, row.reason, row.who, visit.holds[0].start);
    }
  } else if (row.state !== "unrouted") {
    order.life = row.state;
    if (row.state === "ready") {
      order.review = "passed";
      addEvent(order, "Final release review passed", row.who, entered + 2 * minute);
    }
  }
  return order;
}
const orders = seededRepairs.map(seedRepair);
let nextOrderNumber = Math.max(...orders.map(order => order.id)) + 1;
