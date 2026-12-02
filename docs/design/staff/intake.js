const intakeExamples = [
  ["2022 Toyota RAV4", "Cameron Ellis"], ["2024 Honda CR-V", "Lee Brooks"],
  ["2021 Subaru Forester", "Dani Kim"], ["2020 Ford Explorer", "Quinn Stone"]
];
let drafts = [], editKey = null, draftKey = 0, sampleNumber = 0;
const sampleModels = new Map();
function draftInProgress() {
  const f = $("#intake-form").elements;
  return editKey !== null || ["vin","customer","phone","email","jobType","preset","consent"].some(k => f[k].value.trim());
}
function syncIntakeActions() {
  const writing = draftInProgress();
  $("#save-batch").disabled = !drafts.length || writing;
  $("#add-draft").classList.toggle("tr-button--primary", writing || !drafts.length);
  $("#batch-hint").hidden = !drafts.length || !writing;
  $("#batch-hint").textContent = editKey !== null ? "Save or cancel your edit to check in the list." : "Add the current vehicle or clear the fields to check in the list.";
  const type = $("#car-job-type").value, preset = $("#car-preset").value;
  $("#job-guidance").textContent = type === "insurance" ? "Keep the insurer, claim number, adjuster and existing estimate with the jacket or estimating record." : jobTypes[type]?.approval || "You can classify this visit after check-in.";
  $("#intake-path").textContent = routePreview(preset);
  $("#intake-path").hidden = !preset;
}
function jobTypeOptions(selected = "") {
  return '<option value="">Not recorded</option>' + Object.entries(jobTypes).map(([key,t]) =>
    '<option value="' + key + '"' + (selected === key ? ' selected' : '') + '>' + t.label + '</option>').join("");
}
function routePreview(key) {
  return presets[key]?.route.map(dept => dept === "office" ? shopActivities.office.label : departments[dept].name).join(" → ") || "";
}
function presetOptions(placeholder) {
  return '<option value="">' + escapeText(placeholder) + '</option>' + Object.entries(presets).map(([key, item]) =>
    '<option value="' + key + '">' + escapeText(item.name) + '</option>').join('');
}
function openVinMatches(vin) { return orders.filter(o => o.vin === vin && o.life !== "delivered"); }
function currentVin() { return $("#car-vin").value.trim().toUpperCase(); }
function showVinMatches() {
  const matches = openVinMatches(currentVin());
  $("#vin-conflict").hidden = !matches.length;
  $("#exception-field").hidden = !actor?.manage || !matches.length;
  $("#vin-matches").innerHTML = matches.length ? 'Open visit for this VIN: ' + matches.map(o =>
    '<button type="button" class="inline-button" data-order="' + o.id + '">RO-' + o.id + '</button>').join(', ') +
    '. ' + (actor?.manage ? 'Review the existing visit before approving a separate job.' : 'Use the existing order or ask a manager to review a separate job.') : '';
}
function clearIntakeError(input) {
  input.removeAttribute("aria-invalid");
  input.removeAttribute("aria-describedby");
  document.getElementById(input.id + "-error")?.remove();
}
function showIntakeError(input, message) {
  clearIntakeError(input);
  const error = document.createElement("span");
  error.className = "tr-error"; error.id = input.id + "-error"; error.textContent = message;
  input.closest("label").append(error);
  input.setAttribute("aria-invalid","true"); input.setAttribute("aria-describedby",error.id);
}
function resetDraftForm() {
  $("#intake-form").reset(); editKey = null;
  for (const input of $("#intake-form").querySelectorAll("[aria-invalid]")) clearIntakeError(input);
  $("#draft-title").textContent = "Vehicle details"; $("#add-draft").textContent = "Add to check-in list";
  $("#cancel-draft").hidden = true;
  showVinMatches(); syncIntakeActions();
}
function clearIntakeSession() { drafts = []; $("#intake-search").value = ""; resetDraftForm(); }
function populateDraft(data) {
  const fields = $("#intake-form").elements;
  for (const key of ["vin","customer","phone","email","jobType","preset","exception"]) fields[key].value = data[key] || "";
  fields.consent.value = data.consent || "";
  showVinMatches(); $("#cancel-draft").hidden = false; syncIntakeActions();
}
function fillSample() {
  const index = sampleNumber++;
  const [vehicle, customer] = intakeExamples[index % intakeExamples.length];
  const vin = exampleVIN(200000 + index);
  sampleModels.set(vin,vehicle);
  for (const input of $("#intake-form").querySelectorAll("[aria-invalid]")) clearIntakeError(input);
  populateDraft({vin,customer,phone:"(661) 555-" + String(150 + index % 48).padStart(4,"0")});
  $("#cancel-draft").textContent = editKey === null ? "Clear fields" : "Cancel edit";
  announce("Sample vehicle filled in. Choose a workflow or add it to the list.");
}
function stageVehicle(event) {
  event.preventDefault();
  if (!actor?.intake) return;
  const f = $("#intake-form").elements;
  for (const input of $("#intake-form").querySelectorAll("[aria-invalid]")) clearIntakeError(input);
  const vin = currentVin(), matches = openVinMatches(vin), errors = [];
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) errors.push([f.vin,"Enter a 17-character VIN. VINs omit I, O and Q."]);
  else if (drafts.some(d => d.vin === vin && d.key !== editKey)) errors.push([f.vin,"This vehicle is already on the check-in list. Edit that entry to make changes."]);
  else if (matches.length && !actor.manage) errors.push([f.vin,"An open repair already uses this VIN. Review the existing order."]);
  else if (matches.length && !f.exception.value.trim()) errors.push([f.exception,"Record why this vehicle needs a separate open order."]);
  if (!f.customer.value.trim()) errors.push([f.customer,"Enter the customer’s name."]);
  const phone = f.phone.value.trim(), digits = phone.replace(/\D/g,"");
  if (!/^[+\d()\s.-]+$/.test(phone) || digits.length < 10 || digits.length > 15) errors.push([f.phone,"Enter the customer’s phone number, including the area code."]);
  if (f.email.validity.typeMismatch) errors.push([f.email,"Enter a valid email address or leave this field empty."]);
  if (errors.length) {
    showVinMatches(); errors.forEach(([input, msg]) => showIntakeError(input,msg)); errors[0][0].focus(); return;
  }
  const data = { key: editKey ?? ++draftKey, vin, vehicle: sampleModels.get(vin) || orders.find(o => o.vin === vin)?.vehicle,
    customer: f.customer.value.trim(), phone, email: f.email.value.trim(), jobType: f.jobType.value, preset: f.preset.value, consent: f.consent.value,
    exception: matches.length ? f.exception.value.trim() : "", reviewed: matches.map(o => o.id).join(",") };
  if (editKey === null) drafts.push(data);
  else drafts[drafts.findIndex(d => d.key === editKey)] = data;
  resetDraftForm(); renderIntake(); f.vin.focus();
  announce("Check-in list updated. " + drafts.length + (drafts.length === 1 ? " vehicle" : " vehicles") + " to check in.");
}
function renderIntake() {
  $("#draft-count").textContent = drafts.length;
  $("#draft-list").innerHTML = drafts.length ? drafts.map(d => '<div class="draft-row"><div class="draft-info"><strong>' +
    escapeText(d.vehicle || "Vehicle ending " + d.vin.slice(-6)) + '</strong><span>' + escapeText(d.customer) + ' · ' + escapeText(d.phone) +
    '</span><span class="meta">' + escapeText(d.vin) + '</span><small>' + (d.jobType ? jobTypes[d.jobType].label + ' · ' : '') + escapeText(presets[d.preset]?.name || "Awaiting Workflow") +
    '</small></div><div class="draft-tools"><button type="button" class="icon-button" data-edit="' + d.key + '" aria-label="Edit vehicle ending ' + d.vin.slice(-6) +
    '">' + icon("pencil") + '</button><button type="button" class="icon-button" data-remove="' + d.key + '" aria-label="Remove vehicle ending ' + d.vin.slice(-6) + '">' + icon("close") + '</button></div></div>').join("") :
    '<div class="batch-empty">' + icon("car") + '<strong>No vehicles on the list yet</strong><p>Add a vehicle from the form. You can review several before checking them in.</p></div>';
  syncIntakeActions();
  $("#save-batch").textContent = drafts.length ? "Check in " + drafts.length + (drafts.length === 1 ? " vehicle" : " vehicles") : "Check in vehicles";
  const query = $("#intake-search").value.trim();
  $("#intake-history-title").textContent = query ? "Matching check-ins" : "Recent check-ins";
  const sorted = orders.filter(o => orderMatches(o,query)).sort((a,b) => b.opened - a.opened || b.id - a.id);
  $("#recent-intakes").innerHTML = orderTable((query ? sorted : sorted.slice(0,5)).map(order => ({order})), "No check-ins match this search.");
}
function checkInBatch() {
  if (!actor?.intake || !drafts.length) return;
  const f = $("#intake-form").elements;
  if (draftInProgress()) {
    announce("Add the current vehicle to the list or clear the fields before checking in."); f.vin.focus(); return;
  }
  const pending = drafts.find(d => {
    const matches = openVinMatches(d.vin).map(o => o.id).join(",");
    return matches && (!actor.manage || !d.exception || matches !== d.reviewed);
  });
  if (pending) { editDraft(pending); announce("Review the existing visit for this VIN before checking in."); return; }
  const time = shopNow();
  const created = drafts.map((d, i) => {
    const order = createRepair(nextOrderNumber + i,d,actor.name,time);
    if (d.exception) addEvent(order,"Approved separate visit alongside RO-" + d.reviewed + ": " + d.exception,actor.name,time);
    return order;
  });
  orders.push(...created); nextOrderNumber += created.length;
  drafts = []; $("#intake-search").value = ""; redraw();
  announce("Checked in " + created.map(o => "RO-" + o.id).join(", ") + ".");
  $("#recent-intakes .table-open")?.focus();
}
function editDraft(d) {
  resetDraftForm(); editKey = d.key; populateDraft(d);
  $("#draft-title").textContent = "Edit vehicle"; $("#add-draft").textContent = "Save changes"; $("#cancel-draft").textContent = "Cancel edit"; $("#car-vin").focus();
}
function initializeIntake() {
  $("#intake-search").addEventListener("input",renderIntake);
  $("#car-preset").innerHTML = presetOptions("Assign later · Awaiting Workflow");
  $("#car-job-type").innerHTML = jobTypeOptions();
  $("#intake-form").addEventListener("submit",stageVehicle);
  $("#intake-form").addEventListener("input", e => {
    if (e.target.hasAttribute("aria-invalid")) clearIntakeError(e.target);
    if (e.target.name === "vin") { $("#car-exception").value = ""; showVinMatches(); }
    $("#cancel-draft").hidden = false; $("#cancel-draft").textContent = editKey === null ? "Clear fields" : "Cancel edit"; syncIntakeActions();
  });
  $("#fill-sample").addEventListener("click",fillSample);
  $("#cancel-draft").addEventListener("click",() => { resetDraftForm(); $("#car-vin").focus(); });
  $("#save-batch").addEventListener("click",checkInBatch);
  $("#draft-list").addEventListener("click", e => {
    const edit = e.target.closest("[data-edit]"), remove = e.target.closest("[data-remove]");
    if (edit) {
      if (draftInProgress()) { announce("Save or clear the current vehicle first."); $("#car-vin").focus(); return; }
      editDraft(drafts.find(d => d.key === Number(edit.dataset.edit)));
    }
    if (remove) {
      const key = Number(remove.dataset.remove); drafts = drafts.filter(d => d.key !== key);
      if (editKey === key) resetDraftForm();
      renderIntake(); ($("#draft-list button") || $("#car-vin")).focus(); announce("Vehicle removed from the check-in list.");
    }
  });
}
