const $ = selector => document.querySelector(selector);
const glyphs = {
  board: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m6-16v16"/>',
  intake: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2m-6 8h6m-3-3v6"/>',
  overview: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>',
  task: '<rect x="3" y="4" width="17" height="17" rx="3"/><path d="m7 12 3 3 6-7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  arrowUp: '<path d="M6 18 18 6M6 6h12v12"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  search: '<circle cx="10" cy="10" r="6.5"/><path d="m15 15 5.5 5.5"/>',
  sort: '<path d="M4 6h16M4 12h11M4 18h6"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  book: '<path d="M3 4h6a4 4 0 0 1 3 2 4 4 0 0 1 3-2h6v15h-6a4 4 0 0 0-3 2 4 4 0 0 0-3-2H3ZM12 6v15"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  exit: '<path d="M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5"/>',
  grip: '<path d="M9 6h.1M15 6h.1M9 12h.1M15 12h.1M9 18h.1M15 18h.1" stroke-width="3"/>',
  hold: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6m4-6v6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  car: '<path d="m4 12 2-6h12l2 6 1 2v5H3v-5Zm0 0h16M6 15h2m8 0h2M5 19v2m14-2v2"/>',
  pencil: '<path d="m4 20 4-1L20 7l-3-3L5 16Zm10-13 3 3"/>'
};
function icon(name) { return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + glyphs[name] + '</svg>'; }
function escapeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function initials(name) { return name.split(" ").map(part => part[0]).slice(0, 2).join(""); }
function avatar(name) { return '<span class="avatar" aria-hidden="true">' + escapeText(initials(name)) + '</span>'; }
function announce(message) {
  clearTimeout(announce.timer);
  $("#notice").textContent = message;
  if ($("#order-dialog").open) $("#detail-status").textContent = message;
  announce.timer = setTimeout(() => { $("#notice").textContent = ""; }, 5500);
}
function findOrder(id) { return orders.find(order => order.id === Number(id)); }
function orderMatches(order, query) {
  const text = query.trim().toLowerCase();
  return [order.vehicle, "RO-" + order.id, order.vin].some(value => value.toLowerCase().includes(text));
}
let actor = location.hash === "#login" ? null : staffAccounts[0];
let screen = "", department = "paint", boardLayout = "board", mobileLane = "all";
let dragged = null;
function mayUpdate(visit) { return Boolean(visit && actor?.departments.includes(visit.dept) && ["queued", "progress", "hold"].includes(visit.state)); }
function stageTag(state, label) {
  return '<span class="stage-tag" data-tone="' + state + '"><i aria-hidden="true"></i>' + escapeText(label) + '</span>';
}
function activityTasks(activity) {
  return activity.tasks.map(task => '<li>' + escapeText(task) + '</li>').join("");
}
function renderNavigation() {
  const tabs = [["board", "Department board", "board/" + department]];
  if (actor.intake) tabs.push(["intake", "Vehicle intake", "intake"]);
  if (actor.manage) tabs.push(["overview", "Admin overview", "overview"]);
  $("#work-nav").innerHTML = '<p class="nav-label">Workspace</p>' + tabs.map(([key, label, link]) =>
    '<a class="nav-item" href="#' + link + '"' + (screen === key ? ' aria-current="page"' : '') + '>' + icon(key) + '<span>' + label + '</span></a>').join("");
  $("#dept-nav").innerHTML = '<p class="nav-label">Departments</p>' + Object.entries(departments).map(([key, info]) => {
    const count = orders.filter(order => activeVisit(order)?.dept === key).length;
    return '<a class="dept-item" href="#board/' + key + '"' + (screen === "board" && key === department ? ' aria-current="page"' : '') + '><span class="dept-dot ' + key + '"></span>' + info.name + '<span class="rail-count">' + count + '</span></a>';
  }).join("");
  $("#session-strip").innerHTML = avatar(actor.name) + '<span><strong>' + actor.name + '</strong><small>' + actor.role + '</small></span><a class="icon-button" href="#login" title="Sign out and switch employee" aria-label="Sign out and switch employee">' + icon("exit") + '</a>';
  $("#context-page").textContent = { board: "Department board", intake: "Vehicle intake", overview: "Admin overview" }[screen] || "";
  $("#mobile-person").textContent = actor.name;
  $(".mobile-account").setAttribute("aria-label", "Signed in as " + actor.name + ". Sign out and switch employee.");
  for (const link of document.querySelectorAll(".intake-link")) link.hidden = !actor.intake;
}

function renderCard({ order, visit }) {
  const completed = visit.tasks.filter(task => task.done).length;
  const photo = samplePhotos[visit.photo];
  const hold = visit.state === "hold" ? visit.holds.at(-1) : null;
  const index = order.route.indexOf(visit);
  const descriptionId = "card-summary-" + order.id + "-" + index;
  const elapsed = visitTimes(visit);
  const time = visit.state === "done" ? clockLabel.format(visit.ended) : timeSpan(elapsed.elapsed);
  const editable = mayUpdate(visit);
  const description = [jobTitle(visit), hold?.reason, elapsed.overdue > 0 && visit.state !== "done" ? timeSpan(elapsed.overdue) + " overdue" : "",
    completed + " of " + visit.tasks.length + " tasks complete", "Last updated by " + visit.lastBy].filter(Boolean).join(". ");
  return '<button type="button" class="repair-card" data-order="' + order.id + '" data-visit="' + index + '" draggable="' + editable + '" aria-haspopup="dialog" aria-describedby="' + descriptionId + '" aria-label="Open RO-' + order.id + ', ' + escapeText(order.vehicle) + ', ' + laneNames[visit.state] + (visit.state === "done" ? " at " + time : "") + '">' +
    '<span class="sr-only" id="' + descriptionId + '">' + escapeText(description) + '</span>' +
    '<span class="card-ref"><span>RO-' + order.id + '</span>' + (editable ? icon("grip") : icon("arrowUp")) + '</span>' +
    '<strong class="card-title">' + escapeText(order.vehicle) + '</strong><span class="card-job">' + escapeText(jobTitle(visit)) + '</span>' +
    (photo ? '<img class="card-photo" src="' + photo.url + '" alt="' + photo.alt + '" width="320" height="130">' : '') +
    (hold ? '<span class="card-flag hold">' + icon("hold") + escapeText(hold.reason) + '</span>' : '') +
    (elapsed.overdue > 0 && visit.state !== "done" ? '<span class="card-flag hold">' + icon("clock") + timeSpan(elapsed.overdue) + ' overdue</span>' : '') +
    (visit.state === "done" ? '<span class="card-flag handoff">' + icon("arrow") + destinationName(order,visit) + '</span>' : '') +
    '<span class="card-foot"><span aria-label="' + completed + ' of ' + visit.tasks.length + ' tasks complete">' + icon("task") + completed + '/' + visit.tasks.length + '</span>' +
    '<span title="' + (visit.state === "done" ? "Handoff time" : "Elapsed time in department") + '">' + icon("clock") + time + '</span><span class="card-avatar" title="Last updated by ' + escapeText(visit.lastBy) + '">' + avatar(visit.lastBy) + '</span></span></button>';
}
function orderTable(entries, emptyText) {
  if (!entries.length) return '<p class="empty-result">' + escapeText(emptyText) + '</p>';
  return '<div class="table-wrap"><table class="orders-table"><caption class="sr-only">Repair orders</caption><thead><tr><th>Vehicle / repair order</th><th>Department</th><th>Status</th><th>Last update</th></tr></thead><tbody>' + entries.map(({ order, visit }) => {
    const active = activeVisit(order);
    const stage = visit || active;
    const status = stage ? laneNames[stage.state] : lifeNames[order.life];
    const last = order.events.at(-1);
    const overdue = stage && stage === active ? visitTimes(stage).overdue : 0;
    const attention = order.life === "review" && order.review === "failed" ? "Rework needed" : overdue > 0 ? timeSpan(overdue) + " overdue" : "";
    return '<tr><td><button type="button" class="table-open" aria-haspopup="dialog" data-order="' + order.id + '"' + (visit ? ' data-visit="' + order.route.indexOf(visit) + '"' : '') + '><strong>' + escapeText(order.vehicle) + '</strong><span class="meta">RO-' + order.id + '</span></button></td><td data-label="Department">' + (stage ? departments[stage.dept].name : '—') + '</td><td data-label="Status">' + stageTag(stage?.state || order.life, status) + (attention ? '<small class="table-alert">' + attention + '</small>' : '') + '</td><td data-label="Updated"><time>' + dayLabel.format(last.time) + ' · ' + clockLabel.format(last.time) + '</time></td></tr>';
  }).join("") + '</tbody></table></div>';
}
function renderBoard() {
  const entries = orders.flatMap(o => departmentVisits(o, department));
  const active = entries.filter(e => e.visit.state !== "done").length;
  $("#board-title").textContent = departments[department].name + " department";
  $("#board-crew").textContent = departments[department].members.join(", ");
  $("#board-duties").innerHTML = Object.values(shopActivities).filter(activity => activity.team === department).map(activity =>
    '<div><h3>' + escapeText(activity.label) + '</h3><ul>' + activityTasks(activity) + '</ul></div>').join("");
  $("#board-summary").textContent = active + " active repairs · " + (entries.length - active) + " handed off this shift" + (actor.departments.includes(department) ? "" : " · Read-only");
  $("#mobile-dept").value = department;
  for (const button of document.querySelectorAll("[data-layout]")) button.setAttribute("aria-pressed", String(button.dataset.layout === boardLayout));
  $(".lane-picker").hidden = boardLayout !== "board";
  $("#lane-filter").value = mobileLane;
  const sort = $("#board-sort").value;
  const filtered = entries.filter(({ order }) => orderMatches(order, $("#board-search").value));
  filtered.sort((a, b) => sort === "vehicle" ? a.order.vehicle.localeCompare(b.order.vehicle) : (sort === "newest" ? -1 : 1) * ((a.visit.ended ?? a.visit.entered) - (b.visit.ended ?? b.visit.entered)));
  if (boardLayout === "list") {
    $("#board-content").innerHTML = orderTable(filtered, "No repairs match this view.");
    return;
  }
  $("#board-content").innerHTML = '<div class="kanban">' +
    Object.entries(laneNames).map(([key, name]) => {
      const cards = filtered.filter(e => e.visit.state === key);
      return '<section class="lane" data-lane="' + key + '" data-mobile-visible="' + (mobileLane === "all" || key === mobileLane) + '" aria-label="' + name + '"><header class="lane-head"><i class="lane-dot ' + key + '" aria-hidden="true"></i><h2>' + name + '</h2><span class="count">' + cards.length + '</span></header><div class="lane-cards">' +
        (cards.length ? cards.map(renderCard).join("") : '<p class="lane-empty">' + ($("#board-search").value ? 'No matches' : 'No repairs here') + '</p>') + '</div></section>';
    }).join("") + '</div>';
}

function renderOverview() {
  const select = $("#overview-filter");
  const metrics = [["open","Open repairs"],["unrouted","Awaiting workflow"],["hold","On hold"],["review","Release review"]];
  const matches = (o, filter) => {
    if (filter === "open") return o.life !== "delivered";
    if (filter === "hold") return activeVisit(o)?.state === "hold";
    if (filter === "overdue") { const visit = activeVisit(o); return visit && visitTimes(visit).overdue > 0; }
    return o.life === filter;
  };
  $("#overview-metrics").innerHTML = metrics.map(([key, name]) => '<button type="button" class="metric" data-filter="' + key + '" aria-pressed="' + (select.value === key) + '"><span>' + name + '</span><strong>' + orders.filter(o => matches(o,key)).length + '</strong>' + icon("arrowUp") + '</button>').join("");
  const workload = Object.entries(departments).map(([key, dept]) => {
    const visits = orders.map(activeVisit).filter(v => v?.dept === key);
    return { key, name: dept.name, counts: ["queued","progress","hold"].map(state => visits.filter(v => v.state === state).length), total: visits.length };
  });
  const maxCount = Math.max(1, ...workload.map(row => row.total));
  $("#workload").innerHTML = '<div class="work-bars">' + workload.map(row => '<a href="#board/' + row.key + '"><span class="work-label">' + row.name + '<strong>' + row.total + '</strong></span><span class="work-track" role="img" aria-label="' + row.counts[0] + ' queued, ' + row.counts[1] + ' in progress, ' + row.counts[2] + ' on hold">' +
    row.counts.map((n, i) => '<i class="bar-' + ["queued","progress","hold"][i] + '" style="width:' + (100 * n / maxCount) + '%"></i>').join("") + '</span></a>').join("") + '<div class="bar-legend">' +
    ["queued","progress","hold"].map(k => '<span><i class="lane-dot ' + k + '"></i>' + laneNames[k] + '</span>').join("") + '</div></div>';
  const events = orders.flatMap(order => order.events.map(event => ({ order, event }))).sort((a,b) => b.event.time - a.event.time).slice(0,3);
  $("#activity-feed").innerHTML = events.map(({ order, event }) => '<button class="feed-row" data-order="' + order.id + '">' + avatar(event.who) + '<span><strong>' + escapeText(event.text) + '</strong><small>RO-' + order.id + ' · ' + escapeText(event.who) + '</small></span><time>' + clockLabel.format(event.time) + '</time></button>').join("");
  const entries = orders.filter(o => matches(o,select.value) && orderMatches(o,$("#overview-search").value))
    .sort((a,b) => b.opened - a.opened).map(order => ({ order }));
  $("#overview-orders").innerHTML = orderTable(entries, "No repairs match this filter.");
}

function redraw() {
  if (!actor || screen === "login") return;
  renderNavigation();
  if (screen === "board") renderBoard();
  if (screen === "intake") renderIntake();
  if (screen === "overview") renderOverview();
}
function route(firstLoad = false) {
  if ($("#order-dialog").open) $("#order-dialog").close();
  const [path, requestedDept] = location.hash.slice(1).split("/");
  const dept = requestedDept === "repair" ? "bodywork" : requestedDept;
  if (path === "login" && actor) {
    actor = null;
    clearIntakeSession();
    prepareLogin();
  }
  screen = actor ? path || "board" : "login";
  if (path === "board" && Object.hasOwn(departments, dept) && department !== dept) {
    department = dept; mobileLane = "all"; $("#board-search").value = "";
  }
  if (!["login","board","intake","overview"].includes(screen) || (screen === "overview" && !actor?.manage) || (screen === "intake" && !actor?.intake)) {
    screen = actor ? "board" : "login";
  }
  const canonical = "#" + (screen === "board" ? "board/" + department : screen);
  if (location.hash !== canonical) history.replaceState(null, "", canonical);
  $("#workspace").hidden = screen === "login";
  $("#login-screen").hidden = screen !== "login";
  for (const key of ["board","intake","overview"]) $("#" + key + "-screen").hidden = screen !== key;
  redraw();
  const headline = $("#" + screen + "-screen h1");
  document.title = headline.textContent + " · Trends staff";
  if (!firstLoad) { headline.tabIndex = -1; headline.focus({ preventScroll: true }); window.scrollTo(0,0); }
}

function prepareLogin() {
  const person = staffAccounts.find(p => p.id === $("#login-person").value) || staffAccounts[0];
  const emailMethod = $('#login-form input[value="email"]');
  emailMethod.disabled = !person.email;
  $("#phone-only").hidden = Boolean(person.email);
  if (!person.email) $('#login-form input[value="phone"]').checked = true;
  const method = $("#login-form").elements.method.value;
  $("#login-id").type = method === "phone" ? "tel" : "email";
  $("#identifier-label").textContent = method === "phone" ? "Verified phone number" : "Verified email address";
  $("#login-id").value = person[method];
  $("#login-id").removeAttribute("aria-invalid");
  $("#login-code").value = "";
  $("#login-code").removeAttribute("aria-invalid");
  $("#code-step").hidden = true;
  $("#login-submit").textContent = "Continue";
  $("#login-error").textContent = "";
}
function submitLogin(event) {
  event.preventDefault();
  const person = staffAccounts.find(p => p.id === $("#login-person").value);
  const method = $("#login-form").elements.method.value;
  const normalize = val => method === "email" ? val.trim().toLowerCase() : val.replace(/\D/g, "");
  if (normalize($("#login-id").value) !== normalize(person[method])) {
    $("#login-error").textContent = "Use the verified sample identifier for the selected employee.";
    $("#login-id").setAttribute("aria-invalid","true"); $("#login-id").focus(); return;
  }
  $("#login-id").removeAttribute("aria-invalid");
  if ($("#code-step").hidden) {
    $("#code-step").hidden = false; $("#login-submit").textContent = "Sign in";
    $("#login-error").textContent = ""; $("#login-code").focus(); return;
  }
  if ($("#login-code").value.trim() !== "482610") {
    $("#login-error").textContent = "Enter the six-digit demo code shown under the field.";
    $("#login-code").setAttribute("aria-invalid","true"); $("#login-code").focus(); return;
  }
  actor = person;
  $("#board-search").value = ""; $("#overview-search").value = ""; $("#overview-filter").value = "open";
  department = person.departments.includes("paint") ? "paint" : person.departments[0] || "paint";
  location.hash = person.id === "alex" ? "intake" : "board/" + department;
  announce("Signed in as " + person.name + ".");
}

for (const node of document.querySelectorAll("[data-icon]")) node.innerHTML = icon(node.dataset.icon);
$("#mobile-dept").innerHTML = Object.entries(departments).map(([key,v]) => '<option value="' + key + '">' + v.name + '</option>').join("");
$("#lane-filter").innerHTML = '<option value="all">All stages</option>' + Object.entries(laneNames).map(([key,name]) => '<option value="' + key + '">' + name + '</option>').join("");
const accountOption = p => '<option value="' + p.id + '">' + escapeText(p.name) + ' · ' + escapeText(p.role === "Department preview" ? p.departments.map(key => departments[key].name).join(", ") : p.role) + '</option>';
$("#login-person").innerHTML = '<optgroup label="Fictional demo roles">' + staffAccounts.filter(p => p.intake).map(accountOption).join("") +
  '</optgroup><optgroup label="Management roster · department previews">' + rosterPreviews.map(accountOption).join("") + '</optgroup>';
$("#shop-totals").textContent = Object.keys(shopActivities).length + " activities · " + Object.keys(departments).length + " departments · " + rosterNames.length + " people";
$("#shop-process").innerHTML = Object.values(shopActivities).map(activity => '<li><details><summary>' + escapeText(activity.label) + '</summary><p><strong>Team</strong> ' +
  escapeText(departments[activity.team].members.join(", ")) + '</p><ul>' + activityTasks(activity) + '</ul><a href="#board/' + activity.team + '">Open department board</a></details></li>').join("");
$("#checkin-tasks").innerHTML = activityTasks(shopActivities.checkin);
prepareLogin();
$("#login-person").addEventListener("change", prepareLogin);
$("#login-form").addEventListener("change", e => { if (e.target.name === "method") prepareLogin(); });
$("#login-form").addEventListener("submit", submitLogin);
$("#mobile-dept").addEventListener("change", e => { location.hash = "board/" + e.target.value; });
$("#board-search").addEventListener("input",renderBoard);
$("#board-sort").addEventListener("change",renderBoard);
$("#overview-search").addEventListener("input",renderOverview);
$("#overview-filter").addEventListener("change",renderOverview);
$("#lane-filter").addEventListener("change", e => { mobileLane = e.target.value; renderBoard(); });
document.addEventListener("click", event => {
  const layout = event.target.closest("[data-layout]");
  if (layout) { boardLayout = layout.dataset.layout; renderBoard(); }
  const metric = event.target.closest("[data-filter]");
  if (metric && actor?.manage) { $("#overview-filter").value = metric.dataset.filter; renderOverview(); $("#overview-filter").focus(); }
  const button = event.target.closest("[data-order]");
  if (button && actor && !$("#order-dialog").open) openRepair(Number(button.dataset.order), button.dataset.visit, button);
});
$(".tr-skip").addEventListener("click", event => {
  event.preventDefault();
  (screen === "login" ? $("#login-screen h1") : $("#main")).focus();
});
window.addEventListener("hashchange", () => route());
initializeIntake();
initializeRepairDetail();
route(true);
