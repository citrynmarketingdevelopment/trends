let detail = null;
const detailLabels = {
  start:"Start work", hold:"Place on hold", resume:"Resume work", complete:"Complete & hand off",
  attach:"Attach workflow", pass:"Pass release review", fail:"Fail release review",
  rework:"Route for rework", correction:"Return for correction", withdraw:"Withdraw readiness", pickup:"Record pickup"
};
function openRepair(id, index, origin, intent = "") {
  const order = findOrder(id);
  if (!actor || !order) return;
  const visit = index === undefined ? activeVisit(order) : order.route[Number(index)];
  detail = { id, index: visit ? order.route.indexOf(visit) : -1, version: order.version, origin, intent };
  renderRepair();
  const dialog = $("#order-dialog");
  $("#detail-status").textContent = "";
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  (intent ? $("#command-form select, #command-form textarea, #command-form button") : $("#detail-title"))?.focus();
}
function permittedCommands(order, visit) {
  if (visit) {
    if (visit !== activeVisit(order) || !mayUpdate(visit)) return [];
    const actions = { queued:["start","hold"], progress:["complete","hold"], hold:["resume"] }[visit.state] || [];
    if (visit.dept === "qc" && actor.manage && ["progress","hold"].includes(visit.state)) actions.push("correction");
    return actions;
  }
  if (order.life === "unrouted" && actor.intake) return ["attach"];
  if (order.life === "review") return order.review === "failed" ? (actor.manage ? ["rework"] : []) : (actor.release ? ["pass","fail"] : []);
  if (order.life === "ready") return [...(actor.intake ? ["pickup"] : []), ...(actor.manage ? ["withdraw"] : [])];
  return [];
}
function commandForm(order, visit) {
  const action = detail.intent;
  const next = order.route[detail.index + 1];
  const nextName = next ? departments[next.dept].name : "final release review";
  const openTasks = visit?.tasks.filter(t => !t.done).length || 0;
  const prompts = {
    complete:"Completing this visit sends RO-" + order.id + " to " + nextName + "." +
      (openTasks ? " " + openTasks + (openTasks === 1 ? " task remains unchecked." : " tasks remain unchecked.") : ""),
    hold:"Record what is blocking work. The vehicle stays with this department.",
    attach:"The first department will receive this vehicle as soon as you attach the workflow.",
    pass:"Confirm you completed the physical final inspection. A passing review marks this vehicle ready for pickup.",
    fail:"Record the inspection finding. Management can then route the vehicle for rework.",
    rework:"Choose the department responsible for correcting the issue. A fresh release review follows this visit.",
    correction:"Send the finding to the responsible department. The vehicle returns to a fresh Quality Control visit before the remaining work.",
    withdraw:"This cancels pickup readiness and flags the front desk to follow up. A fresh release review will be required.",
    pickup: (jobTypes[order.jobType]?.delivery || "Confirm payment or billing arrangements.") + " Finalize the paperwork, review repairs, care and warranty information, and obtain delivery sign-off at actual handover."
  };
  let fields = "";
  if (action === "attach") fields = '<label class="tr-field"><span class="tr-label">Published workflow</span><select class="tr-control" name="preset" aria-describedby="attach-path" required>' + presetOptions("Choose a workflow") + '</select></label><p id="attach-path" class="preset-path"></p>';
  if (["rework","withdraw","correction"].includes(action)) fields = '<label class="tr-field"><span class="tr-label">Rework department</span><select class="tr-control" name="dept" required><option value="">Choose department</option>' +
    Object.entries(departments).filter(([key]) => action !== "correction" || key !== "qc").map(([key,d]) => '<option value="' + key + '">' + d.name + '</option>').join('') + '</select></label>' +
    '<label class="task-row" id="alignment-choice" hidden><input type="checkbox" name="needsAlignment" disabled><span>This correction affects alignment. Add a new Tires / Wheels / Alignment visit after it.</span></label>';
  if (["hold","fail","rework","withdraw","correction"].includes(action)) fields += '<label class="tr-field"><span class="tr-label">Reason (required)</span><textarea rows="2" class="tr-control" name="reason" maxlength="240" required></textarea></label>';
  if (action === "complete" && visit.dept === "office") fields += '<label class="task-row"><input name="officeClear" type="checkbox" required><span>Required approvals are in hand and the needed parts have arrived and been checked.</span></label>';
  return '<form id="command-form" class="command-form"><h3>' + detailLabels[action] + '</h3><p>' + escapeText(prompts[action]) + '</p>' + fields +
    '<div class="detail-actions"><button type="submit" class="tr-button tr-button--primary">' + (action === "complete" ? "Confirm handoff" : detailLabels[action]) + '</button><button type="button" class="text-button" data-act="cancel">Cancel</button></div></form>';
}
function renderRepair() {
  const order = findOrder(detail.id), visit = order.route[detail.index], allowed = permittedCommands(order,visit);
  const isEditable = Boolean(visit && visit === activeVisit(order) && mayUpdate(visit));
  const nextName = visit ? destinationName(order,visit) : "";
  const hold = visit?.state === "hold" ? visit.holds.at(-1) : null;
  const actionMarkup = detail.intent && allowed.includes(detail.intent) ? commandForm(order,visit) :
    allowed.map((key,i) => '<button type="button" data-act="' + key + '" class="tr-button' + (i === 0 ? ' tr-button--primary' : '') + '">' + detailLabels[key] + '</button>').join('');
  const photo = samplePhotos[visit?.photo];
  const times = visit ? visitTimes(visit) : null;
  const permissionHint = visit && !isEditable ? (visit.state === "done" ? 'Completed visit · read-only' : 'Only an authorized ' + departments[visit.dept].name + ' worker can update this stage.') : '';
  const last = order.events.at(-1);
  $("#order-detail").innerHTML = '<header class="drawer-top"><span class="meta">Repair order / RO-' + order.id + '</span><button class="icon-button" type="button" data-act="close" aria-label="Close repair order">' + icon("close") + '</button></header>' +
    '<div class="drawer-body"><div class="drawer-identity"><h2 id="detail-title" tabindex="-1">' + escapeText(order.vehicle) + '</h2><span class="meta">VIN ' + escapeText(order.vin) + '</span></div>' +
    '<div class="state-pair"><div><small>Order status</small>' + stageTag(order.life,lifeNames[order.life]) + '</div><div><small>' + (visit?.state === 'done' ? 'Completed visit' : 'Department stage') + '</small>' + (visit ? stageTag(visit.state,departments[visit.dept].name + ' · ' + laneNames[visit.state]) : '<strong>No active department</strong>') + '</div></div>' +
    (hold ? '<p class="detail-flag">' + icon("hold") + escapeText(hold.reason) + '</p>' : '') +
    (order.review === 'failed' && order.life === 'review' ? '<p class="detail-flag">' + icon("hold") + 'Release review failed. A manager can assign rework.</p>' : '') +
    (permissionHint ? '<p class="permission-hint">' + permissionHint + '</p>' : '') +
    (visit?.dept === 'qc' && isEditable ? '<p class="tr-hint">For a correction, document the finding on hold. A manager can return the car to the responsible department.</p>' : '') +
    (visit?.dept === 'office' && isEditable ? '<p class="tr-hint">' + escapeText(jobTypes[order.jobType]?.approval || 'Confirm who authorizes the repair and supplements for this job.') + '</p>' : '') +
    (actionMarkup ? '<div class="detail-actions action-area">' + actionMarkup + '</div>' : '') +
    (visit ? '<section class="drawer-section"><div class="task-title"><h3>' + escapeText(jobTitle(visit)) + '</h3><span class="meta">' + visit.tasks.filter(t => t.done).length + '/' + visit.tasks.length + ' tasks</span></div><div class="task-list">' +
      visit.tasks.map((task,i) => '<label class="task-row"><input type="checkbox" data-task="' + i + '"' + (task.done ? ' checked' : '') + (isEditable ? '' : ' disabled') + '><span>' + escapeText(task.title) + '</span></label>').join('') +
      '</div>' + (isEditable ? '<details class="add-task"><summary>Add a task</summary><form id="add-task-form"><label class="tr-field"><span class="tr-label">Task description</span><input class="tr-control" name="title" maxlength="100" required></label><button class="tr-button" type="submit">Add task</button></form></details>' : '') +
      '<p class="next-stop">' + icon("arrow") + (visit.state === 'done' ? 'Handed off to ' : 'Next destination ') + '<strong>' + nextName + '</strong></p></section>' : '') +
    '<section class="drawer-section"><div class="task-title"><h3>Repair workflow</h3><span class="meta">Revision ' + (order.revisions.length - 1) + '</span></div>' +
    (order.route.length ? '<ol class="route-stops">' + order.route.map(v => '<li><span>' + escapeText(v.activity) + '</span>' +
      stageTag(v.state, v.state === 'interrupted' ? 'Returned for correction' : v.state === 'done' ? 'Completed' : laneNames[v.state] || 'Upcoming') + '</li>').join('') + '</ol>' : '<p class="soft">Awaiting a repair workflow.</p>') + '</section>' +
    (times ? '<details class="drawer-fold"><summary>Department time</summary><dl class="time-grid">' + [["Elapsed",times.elapsed],["Shop hours",times.shop],["On hold",times.held],["Overdue",times.overdue]].map(([k,v]) => '<div><dt>' + k + '</dt><dd>' + timeSpan(v) + '</dd></div>').join('') + '</dl></details>' : '') +
    (photo ? '<details class="drawer-fold"><summary>Visit photo</summary><figure><img src="' + photo.url + '" alt="' + photo.alt + '"><figcaption>' + escapeText(photo.label) + ' · RO-' + order.id + '<br>' + departments[visit.dept].name + ' · ' + escapeText(visit.photoBy) + ' · ' + dayLabel.format(visit.photoTime) + ' · ' + clockLabel.format(visit.photoTime) + '</figcaption></figure></details>' : '') +
    (actor.intake ? '<details class="drawer-fold" id="office-record"><summary>Office job details · ' + (jobTypes[order.jobType]?.label || 'Unclassified') + '</summary>' +
      (order.life !== "delivered" ? '<form class="office-job-form" id="job-type-form"><label class="tr-field"><span class="tr-label">Job type (optional)</span><select name="jobType" class="tr-control">' + jobTypeOptions(order.jobType) + '</select></label><button class="tr-button" type="submit">Save job type</button></form>' : '') +
      '<p>' + escapeText(jobTypes[order.jobType]?.approval || 'Office can classify the visit when the approval contact is known.') + '</p></details>' : '') +
    (actor.intake ? '<details class="drawer-fold"><summary>Customer contact</summary><p>' + escapeText(order.customer) + '<br>' + escapeText(order.phone) + (order.email ? '<br>' + escapeText(order.email) : '') + '<br>Repair texts: ' + ({granted:"Verbal permission recorded",declined:"Customer declined"}[order.consent] || "No permission recorded") + (order.jobType === "dealership" ? '<br>Office arranges dealer updates with the authorized contact.' : '') + '</p></details>' : '') +
    '<details class="drawer-fold"><summary>Activity history</summary><ol class="history">' + [...order.events].reverse().map(ev => '<li><strong>' + escapeText(ev.text) + '</strong><span>' + escapeText(ev.who) + ' · ' + dayLabel.format(ev.time) + ' · ' + clockLabel.format(ev.time) + '</span></li>').join('') + '</ol></details>' +
    '<p class="last-update">Last update by ' + escapeText(last.who) + ' · ' + clockLabel.format(last.time) + '</p></div>';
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
    $("#order-dialog").close(); redraw(); announce("This order changed. Reopen it to see the current stage."); return null;
  }
  return {order, visit:order.route[detail.index]};
}
function applyCommand(key, form) {
  const record = currentRecord();
  if (!record) return;
  const {order,visit} = record;
  if (!permittedCommands(order,visit).includes(key)) return;
  const reasonInput = form?.elements.reason;
  const reason = reasonInput?.value.trim();
  if (reasonInput && !reason) { reasonInput.setCustomValidity("Enter a reason."); reasonInput.reportValidity(); return; }
  const now = shopNow(), who = actor.name;
  let message;
  if (key === "complete" && visit.dept === "office" && !form?.elements.officeClear?.checked) return;
  if (key === "attach") {
    const keyChosen = form.elements.preset.value;
    if (!presets[keyChosen]) return;
    attachRoute(order,keyChosen,who,now);
    detail.index = 0; message = departments[order.route[0].dept].name + " received RO-" + order.id + ".";
  } else if (["rework","withdraw","correction"].includes(key)) {
    const dept = form.elements.dept.value;
    if (!Object.hasOwn(departments,dept) || (key === "correction" && dept === "qc")) return;
    const added = makeVisit(dept);
    Object.assign(added,{state:"queued",entered:now,lastBy:who,job:"Rework · " + reason});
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
    order.life = "production"; order.review = ""; detail.index = order.route.indexOf(added);
    message = (key === "withdraw" ? "Readiness withdrawn; front desk follow-up required. " : key === "correction" ? "QC returned the car for correction. " : "") + departments[dept].name + " queued for rework: " + reason;
  } else if (key === "pass") {
    order.review = "passed"; order.life = "ready"; message = "Final release review passed. Ready for pickup.";
  } else if (key === "fail") {
    order.review = "failed"; message = "Final review failed: " + reason;
  } else if (key === "pickup") {
    order.life = "delivered"; message = "Pickup recorded. Vehicle delivered.";
  } else {
    const deptName = departments[visit.dept].name;
    visit.lastBy = who;
    if (key === "start") { visit.state = "progress"; message = deptName + " work started."; }
    if (key === "hold") {
      visit.prior = visit.state; visit.state = "hold"; visit.holds.push({start:now,end:null,reason});
      message = deptName + " on hold: " + reason;
    }
    if (key === "resume") {
      visit.holds.at(-1).end = now; visit.state = visit.prior;
      message = deptName + (visit.state === "queued" ? " returned to queue." : " work resumed.");
    }
    if (key === "complete") {
      visit.state = "done"; visit.ended = now;
      const next = order.route[detail.index + 1];
      visit.sentTo = next?.dept || "release";
      if (next) Object.assign(next,{state:"queued",entered:now,lastBy:who});
      else { order.life = "review"; order.review = ""; }
      message = deptName + " completed. " + (next ? departments[next.dept].name + " queued." : "Awaiting final release review.");
    }
  }
  if (key !== "attach") addEvent(order,message,who,now);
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
function initializeRepairDetail() {
  const dialog = $("#order-dialog"), board = $("#board-content");
  dialog.addEventListener("close", () => {
    const prior = detail; detail = null;
    if (!prior || !actor || screen === "login") return;
    const selector = "#" + screen + '-screen [data-order="' + prior.id + '"]';
    const original = prior.origin?.isConnected ? prior.origin : document.querySelector(selector + '[data-visit="' + prior.index + '"]') || document.querySelector(selector);
    (original || $("#" + screen + "-screen h1"))?.focus({preventScroll:true});
  });
  dialog.addEventListener("click",e => {
    const button = e.target.closest("[data-act]");
    if (!button) return;
    if (button.dataset.act === "close") { dialog.close(); return; }
    if (button.dataset.act === "cancel") {
      const former = detail.intent; detail.intent = ""; renderRepair();
      dialog.querySelector('[data-act="' + former + '"]')?.focus(); return;
    }
    openIntent(button.dataset.act);
  });
  dialog.addEventListener("input",e => { if (e.target.name === "reason") e.target.setCustomValidity(""); });
  dialog.addEventListener("submit",e => {
    e.preventDefault();
    if (e.target.id === "command-form") { applyCommand(detail.intent,e.target); return; }
    if (e.target.id === "job-type-form") {
      const record = currentRecord(), type = e.target.elements.jobType.value;
      if (!record || !actor.intake || record.order.life === "delivered" || (type && !Object.hasOwn(jobTypes,type))) return;
      if (record.order.jobType !== type) {
        record.order.jobType = type;
        addEvent(record.order,"Job type changed to " + (jobTypes[type]?.label || "unclassified"),actor.name);
      }
      recordDetailChange(record.order,"Job type saved.","#office-record summary"); return;
    }
    if (e.target.id !== "add-task-form") return;
    const record = currentRecord(), name = e.target.elements.title.value.trim();
    if (!name || !record || record.visit !== activeVisit(record.order) || !mayUpdate(record.visit)) return;
    record.visit.tasks.push({title:name,done:false}); record.visit.lastBy = actor.name;
    addEvent(record.order,"Added task: " + name,actor.name); recordDetailChange(record.order,"Task added.",".add-task summary");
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
    addEvent(record.order,(task.done ? "Completed task: " : "Reopened task: ") + task.title,actor.name);
    recordDetailChange(record.order,"Task updated.",'[data-task="' + input.dataset.task + '"]');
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
