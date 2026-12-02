// Local design fixtures. Refreshing the page starts a new review session.
const staffAccounts = [
  { id: "maya", name: "Maya Torres", role: "Demo manager", departments: Object.keys(departments), intake: true, manage: true, release: true, phone: "(661) 555-0101", email: "maya@example.com" },
  { id: "alex", name: "Alex Morgan", role: "Demo intake worker", departments: ["office"], intake: true, phone: "(661) 555-0103" },
  ...rosterPreviews
];
const presets = {
  full: { name: "Comprehensive collision", version: 3, route: ["estimating","disassembly","office","frame","bodywork","prep","paint","reassembly","mechanical","tires","qc","detail"] },
  refinish: { name: "Paint & detail", version: 1, route: ["paint", "detail"] },
  paint: { name: "Paint only", version: 1, route: ["paint"] },
  body: { name: "Bodywork only", version: 1, route: ["bodywork"] },
  suspension: { name: "Suspension & alignment", version: 1, route: ["estimating","mechanical","tires","qc"] }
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
  return { dept, activity: shopActivities[dept].label, state: "upcoming", entered: null, ended: null, lastBy: "", holds: [], tasks: shopActivities[dept].tasks.map(title => ({ title, done: false })) };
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
  order.revisions.push({ preset: key, version: preset.version, departments: [...preset.route], activities: order.route.map(v => v.activity) });
  Object.assign(order.route[0], { state: "queued", entered: time, lastBy: who });
  order.life = "production";
  addEvent(order, "Attached " + preset.name + " · " + departments[order.route[0].dept].name + " queued", who, time);
}
function createRepair(id, contact, who, time) {
  const order = {
    id, vin: contact.vin, vehicle: contact.vehicle || "Vehicle ending " + contact.vin.slice(-6),
    customer: contact.customer, phone: contact.phone, email: contact.email || "", consent: contact.consent || "", jobType: contact.jobType || "",
    opened: time, life: "unrouted", route: [], routeName: "", revisions: [{ preset: null, departments: [], activities: [] }], version: 0,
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
  { id: 2156, vehicle: "2022 Honda Accord", customer: "Sam Reed", preset: "full", dept: "paint", state: "queued", age: 48, job: "Refinish front bumper", who: "Hugo" },
  { id: 2154, vehicle: "2021 Ford F-150", customer: "Morgan Bell", preset: "full", dept: "paint", state: "queued", age: 32, job: "Blend passenger-side doors", who: "Tony" },
  { id: 2152, vehicle: "2020 Lexus ES 350", customer: "Jordan Lee", preset: "refinish", dept: "paint", state: "queued", age: 18, job: "Match rear quarter color", who: "Alex Morgan" },
  { id: 2142, vehicle: "2023 Mazda CX-5", customer: "Casey Lane", preset: "refinish", dept: "paint", state: "progress", age: 142, tasks: 3, job: "Refinish rear door", who: "JJ", photo: "finish" },
  { id: 2147, vehicle: "2020 Toyota Camry", customer: "Devon West", preset: "paint", dept: "paint", state: "progress", age: 85, tasks: 1, job: "Blend left fender", who: "JJ" },
  { id: 2144, vehicle: "2019 Subaru Outback", customer: "Parker Dale", preset: "full", dept: "paint", state: "hold", age: 1190, tasks: 1, job: "Match quarter-panel finish", who: "JJ", reason: "Waiting for color approval" },
  { id: 2140, vehicle: "2022 BMW 330i", customer: "Jamie Wells", preset: "refinish", dept: "detail", state: "progress", age: 40, tasks: 1, job: "Clean and inspect exterior", who: "Carlos" },
  { id: 2137, vehicle: "2021 Kia Telluride", customer: "Riley Moss", preset: "paint", state: "review", age: 62, who: "JJ" },
  { id: 2155, vehicle: "2023 Tesla Model 3", customer: "Taylor Park", preset: "full", dept: "frame", state: "queued", age: 76, job: "Inspect rear structure", who: "Alex Morgan" },
  { id: 2146, vehicle: "2020 Chevrolet Tahoe", customer: "Harper Wood", preset: "full", dept: "frame", state: "progress", age: 1850, tasks: 1, job: "Align front structure", who: "Tony", photo: "frame" },
  { id: 2141, vehicle: "2022 Nissan Altima", customer: "Avery Lake", preset: "body", dept: "bodywork", state: "hold", age: 105, job: "Replace bumper support", who: "Hugo", reason: "Bumper bracket on order" },
  { id: 2135, vehicle: "2019 Audi Q5", customer: "Sky Allen", preset: "body", state: "ready", age: 25, who: "Maya Torres" },
  { id: 2157, vehicle: "2021 Hyundai Tucson", customer: "Robin Hart", state: "unrouted", age: 12, who: "Alex Morgan" },
  { id: 2158, vehicle: "2024 Honda Civic", customer: "Drew Ford", state: "unrouted", age: 6, who: "Alex Morgan" },
  { id: 2128, vehicle: "2020 Honda Pilot", customer: "Sage Allen", jobType: "insurance", preset: "full", dept: "office", state: "hold", age: 180, tasks: 1, reason: "Supplement awaits insurer review", who: "Sara" },
  { id: 2129, vehicle: "2023 Toyota Tacoma", customer: "Rowan Blair", jobType: "dealership", preset: "full", dept: "estimating", state: "progress", age: 48, tasks: 1, who: "Eissa" },
  { id: 2130, vehicle: "2021 Ford Escape", customer: "Emery Cole", preset: "full", dept: "disassembly", state: "progress", age: 95, tasks: 1, who: "Ben" },
  { id: 2131, vehicle: "2022 Kia K5", customer: "Rene Fox", preset: "full", dept: "prep", state: "queued", age: 65 },
  { id: 2132, vehicle: "2019 Honda CR-V", customer: "Lane Finch", preset: "full", dept: "reassembly", state: "progress", age: 115, tasks: 1, who: "Cesar" },
  { id: 2133, vehicle: "2020 Ford Edge", customer: "Ash Davis", preset: "suspension", dept: "mechanical", state: "progress", age: 105, tasks: 1, who: "Ronnie" },
  { id: 2134, vehicle: "2023 Nissan Rogue", customer: "Casey Shaw", preset: "suspension", dept: "tires", state: "queued", age: 42 },
  { id: 2153, vehicle: "2022 Mazda CX-30", customer: "Brook Perry", preset: "full", dept: "qc", state: "progress", age: 75, tasks: 2, who: "Manuel" }
];
function exampleVIN(n) { return "1HGCM8263DA" + String(n).padStart(6, "0"); }
function seedRepair(row, index) {
  const entered = sampleTime - row.age * minute;
  const route = row.preset ? presets[row.preset].route : [];
  const current = row.dept ? route.indexOf(row.dept) : route.length;
  const opened = entered - current * 110 * minute;
  const contact = { ...row, jobType: row.jobType ?? ["insurance","outOfPocket",""][index % 3], vin: exampleVIN(row.id), phone: "(661) 555-" + String(110 + index).padStart(4, "0"), consent: !row.jobType && index % 3 !== 0 ? "granted" : "" };
  const order = createRepair(row.id, contact, "Alex Morgan", opened);
  for (let i = 0; i < current; i++) {
    const visit = order.route[i];
    const ended = opened + (i + 1) * 110 * minute;
    const members = departments[visit.dept].members;
    Object.assign(visit, { entered: ended - 110 * minute, ended, state: "done", sentTo: route[i + 1] || "release", lastBy: members[index % members.length] });
    for (const task of visit.tasks) task.done = true;
    addEvent(order, departments[visit.dept].name + " completed", visit.lastBy, ended);
  }
  if (row.dept) {
    const visit = order.route[current];
    const queuedBy = current ? order.route[current - 1].lastBy : "Alex Morgan";
    Object.assign(visit, { entered, state: row.state, lastBy: row.state === "queued" ? queuedBy : row.who });
    visit.job = row.job;
    visit.tasks.forEach((task, i) => { task.done = i < (row.tasks || 0); });
    if (current) addEvent(order, departments[row.dept].name + " queued", queuedBy, entered);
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
