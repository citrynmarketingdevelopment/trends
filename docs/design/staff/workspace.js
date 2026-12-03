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
  filter: '<path d="M3 7h9m4 0h5M3 17h4m4 0h10"/><circle cx="14" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  book: '<path d="M3 4h6a4 4 0 0 1 3 2 4 4 0 0 1 3-2h6v15h-6a4 4 0 0 0-3 2 4 4 0 0 0-3-2H3ZM12 6v15"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  exit: '<path d="M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5"/>',
  grip: '<path d="M9 6h.1M15 6h.1M9 12h.1M15 12h.1M9 18h.1M15 18h.1" stroke-width="3"/>',
  hold: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6m4-6v6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  car: '<path d="m4 12 2-6h12l2 6 1 2v5H3v-5Zm0 0h16M6 15h2m8 0h2M5 19v2m14-2v2"/>',
  pencil: '<path d="m4 20 4-1L20 7l-3-3L5 16Zm10-13 3 3"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
  desktop: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M9 20h6m-3-4v4"/>'
};
function icon(name) { return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + glyphs[name] + '</svg>'; }
function escapeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function initials(name) { return name.split(" ").map(part => part[0]).slice(0, 2).join(""); }
function avatar(name) { return '<span class="avatar" aria-hidden="true">' + escapeText(initials(name)) + '</span>'; }
function announce(message) {
  clearTimeout(announce.timer);
  const text = say(message);
  $("#notice").textContent = text;
  if ($("#order-dialog").open) $("#detail-status").textContent = text;
  announce.timer = setTimeout(() => { $("#notice").textContent = ""; }, 5500);
}
function findOrder(id) { return orders.find(order => order.id === Number(id)); }
function orderMatches(order, query) {
  const text = query.trim().toLowerCase();
  return [vehicleLabel(order), "RO-" + order.id, order.vin].some(value => value.toLowerCase().includes(text));
}
function activityTaskList(key) {
  return activityTaskTitles(key).map(task => '<li>' + escapeText(task) + '</li>').join("");
}
let actor = location.hash === "#login" ? null : staffAccounts[0];
let screen = "", department = "paint", boardLayout = "list", stageFilter = "active";
const compactBoard = window.matchMedia("(max-width: 52rem)");
let dragged = null, currentSession = null, loginNotice = "";
function mayUpdate(visit) { return Boolean(visit && actor?.departments.includes(visit.dept) && ["queued", "progress", "hold"].includes(visit.state)); }
function stageTag(state, label) {
  return '<span class="stage-tag" data-tone="' + state + '"><i aria-hidden="true"></i>' + escapeText(label) + '</span>';
}

// Staff stay signed in on their own phones until they or a manager end the session (AD-20).
function startSession(person) {
  currentSession = { kind: "thisPhone", since: shopNow() };
  person.sessions = [currentSession, ...person.sessions];
}
function endSessions(person, all) {
  person.sessions = all ? [] : person.sessions.filter(session => session !== currentSession);
  if (person === actor && (all || currentSession)) currentSession = null;
}
function deviceLabel(session) { return t("device." + session.kind); }

function renderNavigation() {
  const tabs = [["board", "tab.board", "board/" + department]];
  if (actor.intake) tabs.push(["intake", "tab.intake", "intake"]);
  if (actor.manage) tabs.push(["overview", "tab.overview", "overview"]);
  $("#work-nav").innerHTML = '<p class="nav-label">' + escapeText(t("workspace")) + '</p>' + tabs.map(([key, label, link]) =>
    '<a class="nav-item" href="#' + link + '"' + (screen === key ? ' aria-current="page"' : '') + '>' + icon(key) + '<span>' + escapeText(t(label)) + '</span></a>').join("");
  $("#dept-nav").innerHTML = '<p class="nav-label">' + escapeText(t("departmentsNav")) + '</p>' + Object.keys(departments).map(key => {
    const count = orders.filter(order => activeVisit(order)?.dept === key).length;
    return '<a class="dept-item" href="#board/' + key + '"' + (screen === "board" && key === department ? ' aria-current="page"' : '') + '><span class="dept-dot ' + key + '"></span>' + escapeText(deptName(key)) + '<span class="rail-count">' + count + '</span></a>';
  }).join("");
  $("#session-strip").innerHTML = '<button type="button" class="session-person" data-account aria-haspopup="dialog" aria-label="' + escapeText(t("openAccount", { name: actor.name })) + '">' + avatar(actor.name) +
    '<span><strong>' + escapeText(actor.name) + '</strong><small>' + escapeText(t(actor.role)) + '</small></span></button>' +
    '<a class="icon-button" href="#login" title="' + escapeText(t("signOutSwitch")) + '" aria-label="' + escapeText(t("signOutSwitch")) + '">' + icon("exit") + '</a>';
  $("#context-page").textContent = { board: t("tab.board"), intake: t("tab.intake"), overview: t("tab.overview") }[screen] || "";
  $("#mobile-account").setAttribute("aria-label", t("openAccount", { name: actor.name }));
  for (const brand of document.querySelectorAll(".rail-brand, .mobile-brand")) brand.href = "#board/" + department;
  for (const link of document.querySelectorAll(".intake-link")) link.hidden = !actor.intake;
}

function renderQueueItem({ order, visit }, board) {
  const vehicle = vehicleLabel(order);
  const index = order.route.indexOf(visit);
  const target = ' data-order="' + order.id + '" data-visit="' + index + '"';
  const lane = laneName(visit.state);
  const quick = permittedCommands(order, visit)[0];
  const note = visit.state === "done" ? destinationName(order, visit) : visit.state === "hold" ? visit.holds.at(-1)?.reason : "";
  const label = t("card.open", { id: order.id, vehicle, lane });
  const open = '<button type="button"' + target + ' class="' + (board ? "repair-card" : "queue-repair") + '" aria-haspopup="dialog" aria-label="' + escapeText(label) + '"' +
    (board && quick ? ' draggable="true"' : '') + '><strong class="card-title">' + escapeText(vehicle) + '</strong>' +
    '<span class="queue-meta"><span class="meta">RO-' + order.id + '</span>' + (board ? '' : stageTag(visit.state, lane)) + '</span>' +
    (note ? '<span class="queue-note">' + (visit.state === "done" ? icon("arrow") : '') + escapeText(note) + '</span>' : '') + '</button>';
  if (board) return open;
  if (!quick) return '<li class="queue-row">' + open + '</li>';
  const action = t("quick." + quick);
  const handoff = quick === "complete";
  const button = '<button type="button" class="tr-button queue-action' + (handoff ? ' tr-button--primary' : '') + '"' + target +
    ' data-quick="' + quick + '" aria-label="' + escapeText(t("board.quick", { action, vehicle, id: order.id })) + '"' +
    (handoff ? ' aria-haspopup="dialog"' : '') + '>' + escapeText(action) + (handoff ? icon("arrow") : '') + '</button>';
  return '<li class="queue-row">' + open + button + '</li>';
}
function orderTable(entries, emptyText) {
  if (!entries.length) return '<p class="empty-result">' + escapeText(emptyText) + '</p>';
  return '<div class="table-wrap"><table class="orders-table"><caption class="sr-only">' + escapeText(t("table.caption")) + '</caption><thead><tr><th>' + escapeText(t("table.vehicle")) + '</th><th>' + escapeText(t("field.department")) + '</th><th>' + escapeText(t("table.status")) + '</th><th>' + escapeText(t("table.updated")) + '</th></tr></thead><tbody>' + entries.map(({ order, visit }) => {
    const active = activeVisit(order);
    const stage = visit || active;
    const status = stage ? laneName(stage.state) : lifeName(order.life);
    const last = order.events.at(-1);
    const overdue = stage && stage === active ? visitTimes(stage).overdue : 0;
    const attention = order.life === "review" && order.review === "failed" ? t("table.rework") : overdue > 0 ? t("card.overdue", { time: timeSpan(overdue) }) : "";
    return '<tr><td><button type="button" class="table-open" aria-haspopup="dialog" data-order="' + order.id + '"' + (visit ? ' data-visit="' + order.route.indexOf(visit) + '"' : '') + '><strong>' + escapeText(vehicleLabel(order)) + '</strong><span class="meta">RO-' + order.id + '</span></button></td>' +
      '<td data-label="' + escapeText(t("field.department")) + '">' + (stage ? escapeText(deptName(stage.dept)) : '—') + '</td><td data-label="' + escapeText(t("table.status")) + '">' + stageTag(stage?.state || order.life, status) + (attention ? '<small class="table-alert">' + escapeText(attention) + '</small>' : '') + '</td>' +
      '<td data-label="' + escapeText(t("table.updatedShort")) + '"><time>' + fmtDay(last.time) + ' · ' + fmtClock(last.time) + '</time></td></tr>';
  }).join("") + '</tbody></table></div>';
}
function renderBoard() {
  const entries = orders.flatMap(o => departmentVisits(o, department));
  $("#board-title").textContent = t("board.title", { dept: deptName(department) });
  $("#board-crew").textContent = departments[department].members.join(", ");
  $("#board-duties").innerHTML = Object.keys(shopActivities).filter(key => shopActivities[key].team === department).map(key =>
    '<div><h3>' + escapeText(activityLabel(key)) + '</h3><ul>' + activityTaskList(key) + '</ul></div>').join("");
  $("#mobile-dept").value = department;
  for (const button of document.querySelectorAll("[data-layout]")) button.setAttribute("aria-pressed", String(button.dataset.layout === boardLayout));
  $("#lane-filter").value = stageFilter;
  const sort = $("#board-sort").value;
  const query = $("#board-search").value.trim();
  const lanes = laneKeys.filter(key => stageFilter === "all" || key === stageFilter || (stageFilter === "active" && key !== "done"));
  const filtered = entries.filter(({ order, visit }) => lanes.includes(visit.state) && orderMatches(order, query));
  const priority = { progress: 0, queued: 1, hold: 2, done: 3 };
  filtered.sort((a, b) => {
    if (sort === "vehicle") return vehicleLabel(a.order).localeCompare(vehicleLabel(b.order), lang);
    if (sort === "work" && a.visit.state !== b.visit.state) return priority[a.visit.state] - priority[b.visit.state];
    return (sort === "newest" ? -1 : 1) * ((a.visit.ended ?? a.visit.entered) - (b.visit.ended ?? b.visit.entered));
  });
  $("#board-summary").textContent = tn("board.count", new Set(filtered.map(entry => entry.order.id)).size) + (actor.departments.includes(department) ? "" : t("board.readOnly"));
  const filterCount = Number(Boolean(query)) + Number(stageFilter !== "active");
  $("#filter-label").textContent = filterCount ? t("board.filtered", { n: filterCount }) : t("board.filters");
  if (compactBoard.matches || boardLayout === "list") {
    $("#board-content").innerHTML = filtered.length ? '<ul class="vehicle-queue">' + filtered.map(entry => renderQueueItem(entry, false)).join("") + '</ul>' :
      '<div class="empty-result"><p>' + escapeText(t(filterCount ? "empty.view" : "empty.lane")) + '</p>' +
      (filterCount ? '<button type="button" class="text-button" id="clear-filters">' + escapeText(t("board.clear")) + '</button>' : '') + '</div>';
    return;
  }
  $("#board-content").innerHTML = '<div class="kanban">' +
    lanes.map(key => {
      const cards = filtered.filter(e => e.visit.state === key);
      return '<section class="lane" data-lane="' + key + '" aria-label="' + escapeText(laneName(key)) + '"><header class="lane-head"><i class="lane-dot ' + key + '" aria-hidden="true"></i><h2>' + escapeText(laneName(key)) + '</h2><span class="count">' + cards.length + '</span></header><div class="lane-cards">' +
        (cards.length ? cards.map(entry => renderQueueItem(entry, true)).join("") : '<p class="lane-empty">' + escapeText(query ? t("empty.noMatches") : t("empty.lane")) + '</p>') + '</div></section>';
    }).join("") + '</div>';
}

function renderAccess() {
  const people = staffAccounts;
  $("#access-totals").textContent = t("access.summary", { n: people.reduce((sum, person) => sum + person.sessions.length, 0) });
  $("#staff-access").innerHTML = '<div class="table-wrap"><table class="orders-table access-table"><caption class="sr-only">' + escapeText(t("access.title")) + '</caption><thead><tr><th>' + escapeText(t("access.person")) + '</th><th>' + escapeText(t("departmentsNav")) +
    '</th><th>' + escapeText(t("access.devices")) + '</th><th>' + escapeText(t("access.actions")) + '</th></tr></thead><tbody>' + people.map(person => {
      const self = person === actor;
      const depts = person.departments.length === Object.keys(departments).length ? t("access.allDepts") : person.departments.map(deptName).join(", ") || t("access.noDepts");
      const devices = person.disabled ? t("access.disabled") : tn("access.count", person.sessions.length);
      return '<tr><td><strong>' + escapeText(person.name) + '</strong>' + (self ? ' <span class="meta">' + escapeText(t("access.self")) + '</span>' : '') + '</td>' +
        '<td data-label="' + escapeText(t("departmentsNav")) + '">' + escapeText(depts) + '</td>' +
        '<td data-label="' + escapeText(t("access.devices")) + '">' + escapeText(devices) + '</td>' +
        '<td><div class="access-actions"><button type="button" class="text-button" data-signout-all="' + person.id + '"' + (person.sessions.length ? '' : ' disabled') + ' aria-label="' + escapeText(t("access.signOutAllFor", { name: person.name })) + '">' + escapeText(t("access.signOutAll")) + '</button>' +
        (self ? '' : '<button type="button" class="text-button" data-toggle-disable="' + person.id + '" aria-label="' + escapeText(t(person.disabled ? "access.enableFor" : "access.disableFor", { name: person.name })) + '">' + escapeText(t(person.disabled ? "access.enable" : "access.disable")) + '</button>') + '</div></td></tr>';
    }).join("") + '</tbody></table></div>';
}
function renderOverview() {
  const select = $("#overview-filter");
  const metrics = [["open","metric.open"],["unrouted","filter.unrouted"],["hold","filter.hold"],["review","filter.review"]];
  const matches = (o, filter) => {
    if (filter === "open") return o.life !== "delivered";
    if (filter === "hold") return activeVisit(o)?.state === "hold";
    if (filter === "overdue") { const visit = activeVisit(o); return visit && visitTimes(visit).overdue > 0; }
    return o.life === filter;
  };
  $("#overview-metrics").innerHTML = metrics.map(([key, name]) => '<button type="button" class="metric" data-filter="' + key + '" aria-pressed="' + (select.value === key) + '"><span>' + escapeText(t(name)) + '</span><strong>' + orders.filter(o => matches(o,key)).length + '</strong>' + icon("arrowUp") + '</button>').join("");
  const workload = Object.keys(departments).map(key => {
    const visits = orders.map(activeVisit).filter(v => v?.dept === key);
    return { key, name: deptName(key), counts: ["queued","progress","hold"].map(state => visits.filter(v => v.state === state).length), total: visits.length };
  });
  const maxCount = Math.max(1, ...workload.map(row => row.total));
  $("#workload").innerHTML = '<div class="work-bars">' + workload.map(row => '<a href="#board/' + row.key + '"><span class="work-label">' + escapeText(row.name) + '<strong>' + row.total + '</strong></span><span class="work-track" role="img" aria-label="' + escapeText(t("ov.bars", { q: row.counts[0], p: row.counts[1], h: row.counts[2] })) + '">' +
    row.counts.map((n, i) => '<i class="bar-' + ["queued","progress","hold"][i] + '" style="width:' + (100 * n / maxCount) + '%"></i>').join("") + '</span></a>').join("") + '<div class="bar-legend">' +
    ["queued","progress","hold"].map(k => '<span><i class="lane-dot ' + k + '"></i>' + escapeText(laneName(k)) + '</span>').join("") + '</div></div>';
  const events = orders.flatMap(order => order.events.map(event => ({ order, event }))).sort((a,b) => b.event.time - a.event.time).slice(0,3);
  $("#activity-feed").innerHTML = events.map(({ order, event }) => '<button class="feed-row" data-order="' + order.id + '">' + avatar(event.who) + '<span><strong>' + escapeText(say(event.text)) + '</strong><small>RO-' + order.id + ' · ' + escapeText(event.who) + '</small></span><time>' + fmtClock(event.time) + '</time></button>').join("");
  const entries = orders.filter(o => matches(o,select.value) && orderMatches(o,$("#overview-search").value))
    .sort((a,b) => b.opened - a.opened).map(order => ({ order }));
  $("#overview-orders").innerHTML = orderTable(entries, t("ov.noMatch"));
  renderAccess();
}

function renderAccount() {
  if (!actor) return;
  const sessions = actor.sessions.map(session => '<li>' + icon(session.kind === "computer" ? "desktop" : "phone") + '<span><strong>' + escapeText(deviceLabel(session)) + '</strong><small>' +
    escapeText(t("acct.since", { date: fmtDay(session.since) })) + '</small></span></li>').join("");
  $("#account-panel").innerHTML = '<header class="drawer-top"><span class="meta">' + escapeText(t("acct.title")) + '</span><button class="icon-button" type="button" data-acct="close" aria-label="' + escapeText(t("acct.close")) + '">' + icon("close") + '</button></header>' +
    '<div class="drawer-body"><div class="drawer-identity"><h2 id="account-title" tabindex="-1">' + escapeText(actor.name) + '</h2><span class="meta">' + escapeText(t(actor.role)) + ' · ' + escapeText(actor.phone) + '</span></div>' +
    '<section class="drawer-section"><label class="tr-field"><span class="tr-label">' + escapeText(t("acct.language")) + '</span><select class="tr-control" id="account-language" aria-describedby="account-language-hint">' +
      Object.entries(languageAutonyms).map(([code, name]) => '<option value="' + code + '" lang="' + code + '"' + (code === lang ? ' selected' : '') + '>' + name + '</option>').join("") + '</select></label>' +
      '<p class="tr-hint" id="account-language-hint">' + escapeText(t("acct.langHint")) + '</p></section>' +
    '<section class="drawer-section"><h3>' + escapeText(t("acct.devices")) + '</h3><p class="tr-hint">' + escapeText(t("acct.devicesHint")) + '</p><ul class="device-list">' + sessions + '</ul>' +
      '<div class="detail-actions action-area"><button type="button" class="tr-button tr-button--primary" data-acct="signout-all">' + escapeText(t("access.signOutAll")) + '</button><button type="button" class="tr-button" data-acct="signout">' + escapeText(t("acct.signOut")) + '</button></div></section></div>';
}
function openAccount(origin) {
  renderAccount();
  const dialog = $("#account-dialog");
  dialog.returnFocus = origin;
  if (!dialog.open) dialog.showModal();
  $("#account-title").focus();
}
function signOutEverywhere(person) {
  endSessions(person, true);
  if (person !== actor) return false;
  loginNotice = "login.signedOutAll";
  if ($("#account-dialog").open) $("#account-dialog").close();
  location.hash = "login";
  return true;
}

function buildStaticOptions() {
  $("#mobile-dept").innerHTML = Object.keys(departments).map(key => '<option value="' + key + '">' + escapeText(deptName(key)) + '</option>').join("");
  $("#lane-filter").innerHTML = '<option value="active">' + escapeText(t("board.active")) + '</option><option value="all">' + escapeText(t("lanes.all")) + '</option>' + laneKeys.map(key => '<option value="' + key + '">' + escapeText(laneName(key)) + '</option>').join("");
  const chosen = $("#login-person").value;
  const accountOption = p => '<option value="' + p.id + '">' + escapeText(p.name) + ' · ' + escapeText(p.role === "role.preview" ? p.departments.map(deptName).join(", ") : t(p.role)) + '</option>';
  $("#login-person").innerHTML = '<optgroup label="' + escapeText(t("login.groupDemo")) + '">' + staffAccounts.filter(p => p.intake).map(accountOption).join("") +
    '</optgroup><optgroup label="' + escapeText(t("login.groupRoster")) + '">' + rosterPreviews.map(accountOption).join("") + '</optgroup>';
  if (chosen) $("#login-person").value = chosen;
  $("#shop-totals").textContent = t("ov.totals", { a: Object.keys(shopActivities).length, d: Object.keys(departments).length, p: rosterNames.length });
  $("#shop-process").innerHTML = Object.keys(shopActivities).map(key => '<li><details><summary>' + escapeText(activityLabel(key)) + '</summary><p><strong>' + escapeText(t("ov.team")) + '</strong> ' +
    escapeText(departments[shopActivities[key].team].members.join(", ")) + '</p><ul>' + activityTaskList(key) + '</ul><a href="#board/' + shopActivities[key].team + '">' + escapeText(t("ov.openBoard")) + '</a></details></li>').join("");
  $("#context-date").textContent = fmtWeekday(sampleTime);
  $("#login-language").value = lang;
  buildIntakeOptions();
}
function setLanguage(next) {
  lang = next === "es" ? "es" : "en";
  applyStaticCopy();
  buildStaticOptions();
  relabelLogin();
  redraw();
  if (detail && $("#order-dialog").open) renderRepair();
  if ($("#account-dialog").open) renderAccount();
  const headline = $("#" + (screen || "login") + "-screen h1");
  if (headline) document.title = headline.textContent + " · " + t("staffTitle");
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
  if ($("#account-dialog").open) $("#account-dialog").close();
  const [path, requestedDept] = location.hash.slice(1).split("/");
  const dept = requestedDept === "repair" ? "bodywork" : requestedDept;
  if (path === "login" && actor) {
    endSessions(actor, false);
    actor = null;
    clearIntakeSession();
    prepareLogin();
  }
  screen = actor ? path || "board" : "login";
  if (path === "board" && Object.hasOwn(departments, dept) && department !== dept) {
    department = dept; stageFilter = boardLayout === "board" && !compactBoard.matches ? "all" : "active"; $("#board-search").value = "";
  }
  if (!["login","board","intake","overview"].includes(screen) || (screen === "overview" && !actor?.manage) || (screen === "intake" && !actor?.intake)) {
    screen = actor ? "board" : "login";
  }
  const canonical = "#" + (screen === "board" ? "board/" + department : screen);
  if (location.hash !== canonical) history.replaceState(null, "", canonical);
  $("#workspace").hidden = screen === "login";
  $("#login-screen").hidden = screen !== "login";
  for (const key of ["board","intake","overview"]) $("#" + key + "-screen").hidden = screen !== key;
  if (screen === "login") showLoginNotice();
  redraw();
  const headline = $("#" + screen + "-screen h1");
  document.title = headline.textContent + " · " + t("staffTitle");
  if (!firstLoad) { headline.tabIndex = -1; headline.focus({ preventScroll: true }); window.scrollTo(0,0); }
}

function showLoginNotice() {
  $("#login-notice").hidden = !loginNotice;
  $("#login-notice").textContent = loginNotice ? t(loginNotice) : "";
  loginNotice = "";
}
function relabelLogin() {
  const method = $("#login-form").elements.method.value;
  $("#identifier-label").textContent = method === "phone" ? t("login.verifiedPhone") : t("login.verifiedEmail");
  $("#login-submit").textContent = $("#code-step").hidden ? t("login.continue") : t("login.signIn");
}
function prepareLogin() {
  const person = staffAccounts.find(p => p.id === $("#login-person").value) || staffAccounts[0];
  const emailMethod = $('#login-form input[value="email"]');
  emailMethod.disabled = !person.email;
  $("#phone-only").hidden = Boolean(person.email);
  if (!person.email) $('#login-form input[value="phone"]').checked = true;
  const method = $("#login-form").elements.method.value;
  $("#login-id").type = method === "phone" ? "tel" : "email";
  $("#login-id").value = person[method];
  $("#login-id").removeAttribute("aria-invalid");
  $("#login-code").value = "";
  $("#login-code").removeAttribute("aria-invalid");
  $("#code-step").hidden = true;
  $("#login-error").textContent = "";
  relabelLogin();
}
function submitLogin(event) {
  event.preventDefault();
  const person = staffAccounts.find(p => p.id === $("#login-person").value);
  const method = $("#login-form").elements.method.value;
  const normalize = val => method === "email" ? val.trim().toLowerCase() : val.replace(/\D/g, "");
  $("#login-notice").hidden = true;
  if (person.disabled) { $("#login-error").textContent = t("login.disabled"); $("#login-person").focus(); return; }
  if (normalize($("#login-id").value) !== normalize(person[method])) {
    $("#login-error").textContent = t("login.errId");
    $("#login-id").setAttribute("aria-invalid","true"); $("#login-id").focus(); return;
  }
  $("#login-id").removeAttribute("aria-invalid");
  if ($("#code-step").hidden) {
    $("#code-step").hidden = false; relabelLogin();
    $("#login-error").textContent = ""; $("#login-code").focus(); return;
  }
  if ($("#login-code").value.trim() !== "482610") {
    $("#login-error").textContent = t("login.errCode");
    $("#login-code").setAttribute("aria-invalid","true"); $("#login-code").focus(); return;
  }
  actor = person;
  startSession(person);
  // An employee's saved language follows them to any phone. A first sign-in keeps the language chosen here.
  if (person.lang && person.lang !== lang) setLanguage(person.lang);
  person.lang = lang;
  boardLayout = "list"; stageFilter = "active"; $("#board-sort").value = "work";
  $("#queue-options").hidden = true; $("#queue-filter-button").setAttribute("aria-expanded", "false");
  $("#board-search").value = ""; $("#overview-search").value = ""; $("#overview-filter").value = "open";
  department = person.departments.includes("paint") ? "paint" : person.departments[0] || "paint";
  location.hash = person.id === "alex" ? "intake" : "board/" + department;
  announce(msg("login.signedIn", { name: person.name }));
}

function initializeAccount() {
  const dialog = $("#account-dialog");
  dialog.addEventListener("close", () => { if (actor && dialog.returnFocus?.isConnected) dialog.returnFocus.focus({ preventScroll: true }); });
  dialog.addEventListener("click", e => {
    const button = e.target.closest("[data-acct]");
    if (!button) return;
    const act = button.dataset.acct;
    if (act === "close") dialog.close();
    if (act === "signout") { dialog.close(); location.hash = "login"; }
    if (act === "signout-all") signOutEverywhere(actor);
  });
  dialog.addEventListener("change", e => {
    if (e.target.id !== "account-language") return;
    actor.lang = e.target.value;
    setLanguage(e.target.value);
    $("#account-language").focus();
    announce(msg("lang.saved"));
  });
}

for (const node of document.querySelectorAll("[data-icon]")) node.innerHTML = icon(node.dataset.icon);
applyStaticCopy();
buildStaticOptions();
if (actor) startSession(actor);
prepareLogin();
$("#login-language").addEventListener("change", e => setLanguage(e.target.value));
$("#login-person").addEventListener("change", prepareLogin);
$("#login-form").addEventListener("change", e => { if (e.target.name === "method") prepareLogin(); });
$("#login-form").addEventListener("submit", submitLogin);
$("#mobile-dept").addEventListener("change", e => { location.hash = "board/" + e.target.value; });
$("#queue-filter-button").addEventListener("click", e => {
  const panel = $("#queue-options");
  panel.hidden = !panel.hidden;
  e.currentTarget.setAttribute("aria-expanded", String(!panel.hidden));
});
compactBoard.addEventListener("change", () => { if (actor && screen === "board") renderBoard(); });
$("#board-search").addEventListener("input",renderBoard);
$("#board-sort").addEventListener("change",renderBoard);
$("#overview-search").addEventListener("input",renderOverview);
$("#overview-filter").addEventListener("change",renderOverview);
$("#lane-filter").addEventListener("change", e => { stageFilter = e.target.value; renderBoard(); });
document.addEventListener("click", event => {
  if (event.target.closest("#clear-filters")) {
    $("#board-search").value = ""; stageFilter = "active"; renderBoard(); $("#queue-filter-button").focus(); return;
  }
  const layout = event.target.closest("[data-layout]");
  if (layout && boardLayout !== layout.dataset.layout) {
    boardLayout = layout.dataset.layout;
    if (boardLayout === "board" && stageFilter === "active") stageFilter = "all";
    if (boardLayout === "list" && stageFilter === "all") stageFilter = "active";
    renderBoard();
  }
  const metric = event.target.closest("[data-filter]");
  if (metric && actor?.manage) { $("#overview-filter").value = metric.dataset.filter; renderOverview(); $("#overview-filter").focus(); }
  const account = event.target.closest("[data-account]");
  if (account && actor) { openAccount(account); return; }
  const signOutAll = event.target.closest("[data-signout-all]");
  if (signOutAll && actor?.manage) {
    const person = staffAccounts.find(p => p.id === signOutAll.dataset.signoutAll);
    if (signOutEverywhere(person)) return;
    renderOverview(); announce(msg("access.signedOutOther", { name: person.name }));
    document.querySelector('[data-signout-all="' + person.id + '"]')?.focus();
    return;
  }
  const toggle = event.target.closest("[data-toggle-disable]");
  if (toggle && actor?.manage) {
    const person = staffAccounts.find(p => p.id === toggle.dataset.toggleDisable);
    person.disabled = !person.disabled;
    if (person.disabled) endSessions(person, true);
    renderOverview(); announce(msg(person.disabled ? "access.disabledMsg" : "access.enabledMsg", { name: person.name }));
    document.querySelector('[data-toggle-disable="' + person.id + '"]')?.focus();
    return;
  }
  const button = event.target.closest("[data-order]");
  if (button && actor && !$("#order-dialog").open) openRepair(Number(button.dataset.order), button.dataset.visit, button, button.dataset.quick);
});
$(".tr-skip").addEventListener("click", event => {
  event.preventDefault();
  (screen === "login" ? $("#login-screen h1") : $("#main")).focus();
});
window.addEventListener("hashchange", () => route());
initializeIntake();
initializeRepairDetail();
initializeAccount();
route(true);
