let detail = null;
function commandLabel(key) { return t("cmd." + key); }
function openRepair(id, index, origin, quick = "") {
  const order = findOrder(id);
  if (!actor || !order) return;
  const visit = index === undefined ? activeVisit(order) : order.route[Number(index)];
  if (quick && !permittedCommands(order, visit).includes(quick)) return;
  detail = { id, index: visit ? order.route.indexOf(visit) : -1, version: order.version, origin, quick, intent: quick };
  if (quick === "start" || quick === "resume") { applyCommand(quick); return; }
  renderRepair();
  const dialog = $("#order-dialog");
  $("#detail-status").textContent = "";
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $("#detail-title").focus();
}
function permittedCommands(order, visit) {
  if (visit) {
    if (visit !== activeVisit(order) || !mayUpdate(visit)) return [];
    const actions = { queued:["start","hold"], progress:["complete","hold"], hold:["resume"] }[visit.state] || [];
    if (visit.dept === "qc" && actor.manage && ["progress","hold"].includes(visit.state)) actions.push("correction");
    return actions;
  }
  if (order.life === "unrouted" && actor.intake) return ["attach"];
  // A reviewer can pass, pass after fixing a small issue themselves (FR-06), or fail for department rework.
  if (order.life === "review") return order.review === "failed" ? (actor.manage ? ["rework"] : []) : (actor.release ? ["pass","minor","fail"] : []);
  if (order.life === "ready") return [...(actor.intake ? ["pickup"] : []), ...(actor.manage ? ["withdraw"] : [])];
  return [];
}
function textArea(name, label, hintId = "") {
  return '<label class="tr-field"><span class="tr-label">' + escapeText(label) + '</span><textarea rows="2" class="tr-control" name="' + name + '" maxlength="240" required' +
    (hintId ? ' aria-describedby="' + hintId + '"' : '') + '></textarea></label>';
}
function commandForm(order, visit) {
  const action = detail.intent;
  const openTasks = visit?.tasks.filter(task => !task.done).length || 0;
  const prompts = {
    complete: openTasks ? tn("prompt.openTasks", openTasks) : "",
    hold: t("prompt.hold"), attach: t("prompt.attach"), pass: t("prompt.pass"), minor: t("prompt.minor"), fail: t("prompt.fail"),
    rework: t("prompt.rework"), correction: t("prompt.correction"), withdraw: t("prompt.withdraw"),
    pickup: (jobTypes[order.jobType] ? jobTypeText(order.jobType, "delivery") : t("prompt.pickupDefault")) + t("prompt.pickup")
  };
  let fields = "";
  if (action === "attach") fields = '<label class="tr-field"><span class="tr-label">' + escapeText(t("f.publishedWorkflow")) + '</span><select class="tr-control" name="preset" aria-describedby="attach-path" required>' + presetOptions(t("f.chooseWorkflow")) + '</select></label><p id="attach-path" class="preset-path"></p>';
  if (["rework","withdraw","correction"].includes(action)) fields = '<label class="tr-field"><span class="tr-label">' + escapeText(t("f.reworkDept")) + '</span><select class="tr-control" name="dept" required><option value="">' + escapeText(t("f.chooseDept")) + '</option>' +
    Object.keys(departments).filter(key => action !== "correction" || key !== "qc").map(key => '<option value="' + key + '">' + escapeText(deptName(key)) + '</option>').join('') + '</select></label>' +
    '<label class="task-row" id="alignment-choice" hidden><input type="checkbox" name="needsAlignment" disabled><span>' + escapeText(t("f.alignment")) + '</span></label>';
  if (["hold","fail","rework","withdraw","correction"].includes(action)) fields += textArea("reason", t("f.reason"));
  if (action === "minor") fields += textArea("note", t("f.fixNote"), "fix-hint") + '<p class="tr-hint" id="fix-hint">' + escapeText(t("f.fixHint")) + '</p>';
  if (action === "complete" && visit.dept === "office") fields += '<label class="task-row"><input name="officeClear" type="checkbox" required><span>' + escapeText(t("f.officeClear")) + '</span></label>';
  const heading = action === "complete" ? t("prompt.complete", { next: destinationName(order, visit) }) : commandLabel(action);
  return '<form id="command-form" class="command-form"><h3>' + escapeText(heading) + '</h3>' + (prompts[action] ? '<p>' + escapeText(prompts[action]) + '</p>' : '') + fields +
    '<div class="detail-actions"><button type="submit" class="tr-button tr-button--primary">' + escapeText(action === "complete" ? t("cmd.confirmHandoff") : commandLabel(action)) + '</button><button type="button" class="text-button" data-act="cancel">' + escapeText(t("cmd.cancel")) + '</button></div></form>';
}
function routeStopLabel(visit) {
  if (visit.state === "interrupted") return t("d.returned");
  if (visit.state === "done") return t("d.completed");
  return laneKeys.includes(visit.state) ? laneName(visit.state) : t("d.upcoming");
}
function consentLabel(order) {
  return { granted: t("consent.recorded"), declined: t("consent.declined") }[order.consent] || t("consent.none");
}
function renderRepair() {
  const order = findOrder(detail.id), visit = order.route[detail.index], allowed = permittedCommands(order,visit);
  const isEditable = Boolean(visit && visit === activeVisit(order) && mayUpdate(visit));
  const nextName = visit ? destinationName(order,visit) : "";
  const hold = visit?.state === "hold" ? visit.holds.at(-1) : null;
  const actionMarkup = detail.intent && allowed.includes(detail.intent) ? commandForm(order,visit) :
    allowed.map((key,i) => '<button type="button" data-act="' + key + '" class="tr-button' + (i === 0 ? ' tr-button--primary' : '') + '">' + escapeText(commandLabel(key)) + '</button>').join('');
  const photo = samplePhotos[visit?.photo];
  const times = visit ? visitTimes(visit) : null;
  const permissionHint = visit && !isEditable && visit.state !== "done" ? t("d.onlyDept", { dept: deptName(visit.dept) }) : '';
  const last = order.events.at(-1);
  const minorFlag = order.life === "ready" && order.review === "passedMinor";
  const panel = $("#order-detail");
  const header = '<header class="drawer-top"><span class="meta">' + escapeText(t("d.ro", { id: order.id })) + '</span><button class="icon-button" type="button" data-act="close" aria-label="' + escapeText(t("d.close")) + '">' + icon("close") + '</button></header>' +
    '<div class="drawer-body"><div class="drawer-identity"><h2 id="detail-title" tabindex="-1">' + escapeText(vehicleLabel(order)) + '</h2>' +
    (visit ? stageTag(visit.state, deptName(visit.dept) + ' · ' + routeStopLabel(visit)) : stageTag(order.life, lifeName(order.life))) + '</div>';
  const actions = actionMarkup ? '<div class="detail-actions action-area">' + actionMarkup + '</div>' : '';
  if (detail.quick) {
    panel.innerHTML = header + actions + '</div>';
    return;
  }
  const visitKey = order.id + "/" + detail.index;
  const openFolds = $("#order-dialog").open && panel.dataset.visitKey === visitKey ?
    Array.from(panel.querySelectorAll("details[open][id]"), fold => fold.id) : [];
  panel.dataset.visitKey = visitKey;
  panel.innerHTML = header +
    (hold ? '<p class="detail-flag">' + icon("hold") + escapeText(hold.reason) + '</p>' : '') +
    (order.review === 'failed' && order.life === 'review' ? '<p class="detail-flag">' + icon("hold") + escapeText(t("d.failed")) + '</p>' : '') +
    (minorFlag ? '<p class="detail-flag note">' + icon("check") + '<span>' + escapeText(t("d.minorFlag", { note: order.minorNote })) + '<small>' + escapeText(t("d.internal")) + '</small></span></p>' : '') +
    (permissionHint ? '<p class="permission-hint">' + escapeText(permissionHint) + '</p>' : '') +
    (visit && detail.intent !== "complete" ? '<p class="next-stop">' + icon("arrow") + escapeText(visit.state === 'done' ? t("d.handedTo") : t("d.nextDest")) + ' <strong>' + escapeText(nextName) + '</strong></p>' : '') +
    actions +
    (visit ? '<details class="drawer-fold" id="repair-tasks"><summary>' + escapeText(t("d.checklist")) + ' <span class="meta">' + visit.tasks.filter(task => task.done).length + '/' + visit.tasks.length + '</span></summary><h3>' + escapeText(jobTitle(visit)) + '</h3>' +
      (visit.dept === 'qc' && isEditable ? '<p class="tr-hint">' + escapeText(t("d.qcHint")) + '</p>' : '') +
      (visit.dept === 'office' && isEditable ? '<p class="tr-hint">' + escapeText(jobTypes[order.jobType] ? jobTypeText(order.jobType, "approval") : t("d.officeHint")) + '</p>' : '') +
      '<div class="task-list">' +
      visit.tasks.map((task,i) => '<label class="task-row"><input type="checkbox" data-task="' + i + '"' + (task.done ? ' checked' : '') + (isEditable ? '' : ' disabled') + '><span>' + escapeText(taskTitle(task)) + '</span></label>').join('') +
      '</div>' + (isEditable ? '<details class="add-task"><summary>' + escapeText(t("d.addTask")) + '</summary><form id="add-task-form"><label class="tr-field"><span class="tr-label">' + escapeText(t("d.taskDesc")) + '</span><input class="tr-control" name="title" maxlength="100" required></label><button class="tr-button" type="submit">' + escapeText(t("d.addTaskBtn")) + '</button></form></details>' : '') + '</details>' : '') +
    '<details class="drawer-fold" id="repair-info"><summary>' + escapeText(t("d.more")) + '</summary><p class="meta">VIN ' + escapeText(order.vin) + ' · ' + escapeText(lifeName(order.life)) + '</p>' +
    '<section class="drawer-section"><div class="task-title"><h3>' + escapeText(t("d.workflow")) + '</h3><span class="meta">' + escapeText(t("d.revision", { n: order.revisions.length - 1 })) + '</span></div>' +
    (order.route.length ? '<ol class="route-stops">' + order.route.map(v => '<li><span>' + escapeText(activityLabel(v.dept)) + '</span>' +
      stageTag(v.state, routeStopLabel(v)) + '</li>').join('') + '</ol>' : '<p class="soft">' + escapeText(t("d.awaitingWorkflow")) + '</p>') + '</section>' +
    (times ? '<details class="drawer-fold"><summary>' + escapeText(t("d.time")) + '</summary><dl class="time-grid">' + [["d.elapsed",times.elapsed],["d.shopHours",times.shop],["d.onHold",times.held],["d.overdue",times.overdue]].map(([k,v]) => '<div><dt>' + escapeText(t(k)) + '</dt><dd>' + timeSpan(v) + '</dd></div>').join('') + '</dl></details>' : '') +
    (photo ? '<details class="drawer-fold"><summary>' + escapeText(t("d.photo")) + '</summary><figure><img src="' + photo.url + '" alt="' + escapeText(localized(photo, "alt")) + '"><figcaption>' + escapeText(localized(photo, "label")) + ' · RO-' + order.id + '<br>' + escapeText(deptName(visit.dept)) + ' · ' + escapeText(visit.photoBy) + ' · ' + fmtDay(visit.photoTime) + ' · ' + fmtClock(visit.photoTime) + '</figcaption></figure></details>' : '') +
    (actor.intake ? '<details class="drawer-fold" id="office-record"><summary>' + escapeText(t("d.office", { type: jobTypes[order.jobType] ? jobTypeText(order.jobType, "label") : t("d.unclassified") })) + '</summary>' +
      (order.life !== "delivered" ? '<form class="office-job-form" id="job-type-form"><label class="tr-field"><span class="tr-label">' + escapeText(t("d.jobTypeOpt")) + '</span><select name="jobType" class="tr-control">' + jobTypeOptions(order.jobType) + '</select></label><button class="tr-button" type="submit">' + escapeText(t("d.saveJob")) + '</button></form>' : '') +
      '<p>' + escapeText(jobTypes[order.jobType] ? jobTypeText(order.jobType, "approval") : t("d.classifyLater")) + '</p></details>' : '') +
    (actor.intake ? '<details class="drawer-fold"><summary>' + escapeText(t("d.contact")) + '</summary><p>' + escapeText(order.customer) + '<br>' + escapeText(order.phone) + (order.email ? '<br>' + escapeText(order.email) : '') +
      '<br>' + escapeText(t("d.texts", { state: consentLabel(order) })) +
      '<br>' + escapeText(order.language ? t("d.textLang", { lang: t("langName." + order.language) }) : t("d.textLangDefault")) +
      (order.jobType === "dealership" ? '<br>' + escapeText(t("d.dealer")) : '') + '</p></details>' : '') +
    '<details class="drawer-fold"><summary>' + escapeText(t("d.history")) + '</summary><ol class="history">' + [...order.events].reverse().map(ev => '<li><strong>' + escapeText(say(ev.text)) + '</strong><span>' + escapeText(ev.who) + ' · ' + fmtDay(ev.time) + ' · ' + fmtClock(ev.time) + '</span></li>').join('') + '</ol></details>' +
    '<p class="last-update">' + escapeText(t("d.lastUpdate", { name: last.who, time: fmtClock(last.time) })) + '</p></details></div>';
  for (const id of openFolds) { const fold = document.getElementById(id); if (fold) fold.open = true; }
}
function recordDetailChange(order, message, focusSelector) {
  detail.version = order.version; detail.intent = "";
  redraw(); renderRepair();
  ($(focusSelector || "#detail-title") || $("#detail-title")).focus({preventScroll:true});
  announce(message);
}
function currentRecord() {
  if (!actor || !detail) return null;
  const order = findOrder(detail.id);
  if (!order || order.version !== detail.version) {
    $("#order-dialog").close(); redraw(); announce(msg("d.changed")); return null;
  }
  return {order, visit:order.route[detail.index]};
}
function requiredText(form, name, errorKey) {
  const input = form?.elements[name];
  if (!input) return { ok: true, value: "" };
  const value = input.value.trim();
  if (!value) { input.setCustomValidity(t(errorKey)); input.reportValidity(); return { ok: false }; }
  return { ok: true, value };
}
function applyCommand(key, form) {
  const record = currentRecord();
  if (!record) return;
  const {order,visit} = record;
  if (!permittedCommands(order,visit).includes(key)) return;
  const reasonCheck = requiredText(form, "reason", "err.reason");
  if (!reasonCheck.ok) return;
  const noteCheck = requiredText(form, "note", "err.fixNote");
  if (!noteCheck.ok) return;
  const reason = reasonCheck.value, note = noteCheck.value;
  const now = shopNow(), who = actor.name;
  let message;
  if (key === "complete" && visit.dept === "office" && !form?.elements.officeClear?.checked) return;
  if (key === "attach") {
    const keyChosen = form.elements.preset.value;
    if (!presets[keyChosen]) return;
    attachRoute(order,keyChosen,who,now);
    detail.index = 0; message = msg("ev.received", { dept: { dept: order.route[0].dept }, id: order.id });
  } else if (["rework","withdraw","correction"].includes(key)) {
    const dept = form.elements.dept.value;
    if (!Object.hasOwn(departments,dept) || (key === "correction" && dept === "qc")) return;
    const added = makeVisit(dept);
    Object.assign(added,{state:"queued",entered:now,lastBy:who,job:reason});
    const repairVisits = [added];
    if (["frame","mechanical"].includes(dept) && form.elements.needsAlignment.checked) repairVisits.push(makeVisit("tires"));
    if (key === "correction") {
      if (visit.state === "hold") visit.holds.at(-1).end = now;
      Object.assign(visit,{state:"interrupted",ended:now,lastBy:who});
      order.route.splice(detail.index + 1,0,...repairVisits,makeVisit("qc"));
    } else {
      order.route.push(...repairVisits);
    }
    order.revisions.push({departments:order.route.map(v => v.dept), activities:order.route.map(v => v.activity), reason});
    Object.assign(order, { life: "production", review: "", minorNote: "" }); detail.index = order.route.indexOf(added);
    message = msg({ withdraw: "ev.withdraw", correction: "ev.correction" }[key] || "ev.rework", { dept: { dept }, reason });
  } else if (key === "pass") {
    order.review = "passed"; order.life = "ready"; message = msg("ev.passReady");
  } else if (key === "minor") {
    Object.assign(order, { review: "passedMinor", minorNote: note, life: "ready" });
    message = msg("ev.minorPass", { note });
  } else if (key === "fail") {
    order.review = "failed"; message = msg("ev.fail", { reason });
  } else if (key === "pickup") {
    order.life = "delivered"; message = msg("ev.pickup");
  } else {
    const dept = { dept: visit.dept };
    visit.lastBy = who;
    if (key === "start") { visit.state = "progress"; message = msg("ev.workStarted", { dept }); }
    if (key === "hold") {
      visit.prior = visit.state; visit.state = "hold"; visit.holds.push({start:now,end:null,reason});
      message = msg("ev.hold", { dept, reason });
    }
    if (key === "resume") {
      visit.holds.at(-1).end = now; visit.state = visit.prior;
      message = msg(visit.state === "queued" ? "ev.resumedQueue" : "ev.resumed", { dept });
    }
    if (key === "complete") {
      visit.state = "done"; visit.ended = now;
      const next = order.route[detail.index + 1];
      visit.sentTo = next?.dept || "release";
      if (next) Object.assign(next,{state:"queued",entered:now,lastBy:who});
      else { order.life = "review"; order.review = ""; }
      message = next ? msg("ev.completeNext", { dept, next: { dept: next.dept } }) : msg("ev.completeReview", { dept });
    }
  }
  if (key !== "attach") addEvent(order,message,who,now);
  if (detail.quick) {
    redraw();
    const dialog = $("#order-dialog");
    if (dialog.open) dialog.close();
    else { restoreRepairFocus(detail); detail = null; }
    announce(key === "complete" ? msg("board.sent", { id: order.id, next: { dept: visit.sentTo } }) : message);
    return;
  }
  recordDetailChange(order,message);
}
function openIntent(key) {
  const record = currentRecord();
  if (!record || !permittedCommands(record.order,record.visit).includes(key)) return;
  if (key === "start" || key === "resume") { applyCommand(key); return; }
  detail.intent = key; renderRepair(); $("#command-form select, #command-form textarea, #command-form button")?.focus();
}
function laneCommand(visit, target) {
  if (!mayUpdate(visit)) return "";
  if (target === "progress" && visit.state === "queued") return "start";
  if (target === "hold" && ["queued","progress"].includes(visit.state)) return "hold";
  if (target === visit.prior && visit.state === "hold") return "resume";
  if (target === "done" && visit.state === "progress") return "complete";
  return "";
}
function restoreRepairFocus(prior) {
  if (!prior || !actor || screen === "login") return;
  const selector = "#" + screen + '-screen [data-order="' + prior.id + '"]';
  const original = prior.origin?.isConnected ? prior.origin : document.querySelector(selector + '[data-visit="' + prior.index + '"]') || document.querySelector(selector);
  const fallback = (screen === "board" && $("#board-content [data-order]")) || $("#" + screen + "-screen h1");
  (original || fallback)?.focus();
}
function initializeRepairDetail() {
  const dialog = $("#order-dialog"), board = $("#board-content");
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    restoreRepairFocus(detail); detail = null;
  });
  dialog.addEventListener("click",e => {
    const button = e.target.closest("[data-act]");
    if (!button) return;
    if (button.dataset.act === "close") { dialog.close(); return; }
    if (button.dataset.act === "cancel") {
      if (detail.quick) { dialog.close(); return; }
      const former = detail.intent; detail.intent = ""; renderRepair();
      dialog.querySelector('[data-act="' + former + '"]')?.focus(); return;
    }
    openIntent(button.dataset.act);
  });
  dialog.addEventListener("input",e => { if (["reason","note"].includes(e.target.name)) e.target.setCustomValidity(""); });
  dialog.addEventListener("submit",e => {
    e.preventDefault();
    if (e.target.id === "command-form") { applyCommand(detail.intent,e.target); return; }
    if (e.target.id === "job-type-form") {
      const record = currentRecord(), type = e.target.elements.jobType.value;
      if (!record || !actor.intake || record.order.life === "delivered" || (type && !Object.hasOwn(jobTypes,type))) return;
      if (record.order.jobType !== type) {
        record.order.jobType = type;
        addEvent(record.order,msg("ev.jobType",{ type: { jobType: type } }),actor.name);
      }
      recordDetailChange(record.order,msg("d.jobSaved"),"#office-record summary"); return;
    }
    if (e.target.id !== "add-task-form") return;
    const record = currentRecord(), name = e.target.elements.title.value.trim();
    if (!name || !record || record.visit !== activeVisit(record.order) || !mayUpdate(record.visit)) return;
    const task = {title:name,done:false};
    record.visit.tasks.push(task); record.visit.lastBy = actor.name;
    addEvent(record.order,msg("ev.taskAdded",{ task }),actor.name); recordDetailChange(record.order,msg("d.taskAdded"),".add-task summary");
  });
  dialog.addEventListener("change",e => {
    if (e.target.name === "preset" && $("#attach-path")) $("#attach-path").textContent = routePreview(e.target.value);
    if (e.target.name === "dept" && $("#alignment-choice")) {
      const relevant = ["frame","mechanical"].includes(e.target.value);
      const alignment = e.target.form.elements.needsAlignment;
      $("#alignment-choice").hidden = !relevant; alignment.disabled = !relevant;
      if (!relevant) alignment.checked = false;
    }
    const input = e.target.closest("[data-task]");
    if (!input) return;
    const record = currentRecord();
    if (!record || record.visit !== activeVisit(record.order) || !mayUpdate(record.visit)) return;
    const task = record.visit.tasks[Number(input.dataset.task)];
    task.done = input.checked; record.visit.lastBy = actor.name;
    addEvent(record.order,msg(task.done ? "ev.taskDone" : "ev.taskReopened",{ task }),actor.name);
    recordDetailChange(record.order,msg("d.taskUpdated"),'[data-task="' + input.dataset.task + '"]');
  });
  board.addEventListener("dragstart",e => {
    const card = e.target.closest('.repair-card[draggable="true"]');
    if (!card || !e.dataTransfer) return;
    const order = findOrder(card.dataset.order), index = Number(card.dataset.visit);
    dragged = {id:order.id,index,version:order.version};
    e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain","RO-" + order.id);
    for (const lane of board.querySelectorAll(".lane")) lane.classList.toggle("drop-ok",Boolean(laneCommand(order.route[index],lane.dataset.lane)));
  });
  board.addEventListener("dragover",e => { if (dragged && e.target.closest(".lane.drop-ok")) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; } });
  function clearDrag() {
    dragged = null;
    for (const lane of board.querySelectorAll(".drop-ok")) lane.classList.remove("drop-ok");
  }
  board.addEventListener("drop",e => {
    const lane = e.target.closest(".lane");
    if (!dragged || !lane) return;
    e.preventDefault();
    const move = dragged;
    clearDrag();
    const order = findOrder(move.id), visit = order.route[move.index], key = laneCommand(visit,lane.dataset.lane);
    if (!key || order.version !== move.version || visit !== activeVisit(order)) return;
    const origin = board.querySelector('[data-order="' + order.id + '"][data-visit="' + move.index + '"]');
    openRepair(order.id,move.index,origin); openIntent(key);
  });
  board.addEventListener("dragend",clearDrag);
}
