const intakeExamples = [
  ["2022 Toyota RAV4", "Cameron Ellis", ""], ["2024 Honda CR-V", "Lee Brooks", "es"],
  ["2021 Subaru Forester", "Dani Kim", "en"], ["2020 Ford Explorer", "Quinn Stone", "es"]
];
let drafts = [], editKey = null, draftKey = 0, sampleNumber = 0;
const sampleModels = new Map();
const draftFields = ["vin","customer","phone","email","language","jobType","preset","consent"];
function draftInProgress() {
  const f = $("#intake-form").elements;
  return editKey !== null || draftFields.some(k => f[k].value.trim());
}
function syncIntakeActions() {
  const writing = draftInProgress();
  $("#save-batch").disabled = !drafts.length || writing;
  $("#add-draft").classList.toggle("tr-button--primary", writing || !drafts.length);
  $("#batch-hint").hidden = !drafts.length || !writing;
  $("#batch-hint").textContent = editKey !== null ? t("in.hintEdit") : t("in.hintAdd");
  $("#draft-title").textContent = editKey !== null ? t("in.edit") : t("in.details");
  $("#add-draft").textContent = editKey !== null ? t("in.save") : t("in.add");
  $("#cancel-draft").textContent = editKey !== null ? t("in.cancel") : t("in.clear");
  const f = $("#intake-form").elements, type = f.jobType.value, preset = f.preset.value;
  $("#job-guidance").textContent = type === "insurance" ? t("in.jobInsurance") : jobTypes[type] ? jobTypeText(type, "approval") : t("in.jobLater");
  $("#intake-path").textContent = routePreview(preset);
  $("#intake-path").hidden = !preset;
  // Staff read the consent script in the customer's language, whatever their own screen language is.
  const scriptLang = f.language.value || "en";
  $("#consent-script-text").textContent = consentScripts[scriptLang];
  $("#consent-script-text").lang = scriptLang;
  $("#consent-script-note").textContent = t("consent.scriptNote", { lang: t("langName." + scriptLang) }) + (f.language.value ? "" : " " + t("consent.chooseLang"));
}
function jobTypeOptions(selected = "") {
  return '<option value="">' + escapeText(t("common.notRecorded")) + '</option>' + Object.keys(jobTypes).map(key =>
    '<option value="' + key + '"' + (selected === key ? ' selected' : '') + '>' + escapeText(jobTypeText(key, "label")) + '</option>').join("");
}
function routePreview(key) {
  return presets[key]?.route.map(dept => dept === "office" ? activityLabel("office") : deptName(dept)).join(" → ") || "";
}
function presetOptions(placeholder) {
  return '<option value="">' + escapeText(placeholder) + '</option>' + Object.keys(presets).map(key =>
    '<option value="' + key + '">' + escapeText(presetName(key)) + '</option>').join('');
}
function openVinMatches(vin) { return orders.filter(o => o.vin === vin && o.life !== "delivered"); }
function currentVin() { return $("#car-vin").value.trim().toUpperCase(); }
function showVinMatches() {
  const matches = openVinMatches(currentVin());
  $("#vin-conflict").hidden = !matches.length;
  $("#exception-field").hidden = !actor?.manage || !matches.length;
  $("#vin-matches").innerHTML = matches.length ? escapeText(t("in.openVisit")) + ' ' + matches.map(o =>
    '<button type="button" class="inline-button" data-order="' + o.id + '">RO-' + o.id + '</button>').join(', ') +
    '. ' + escapeText(actor?.manage ? t("in.reviewManager") : t("in.reviewStaff")) : '';
}
function clearIntakeError(input) {
  input.removeAttribute("aria-invalid");
  input.removeAttribute("aria-describedby");
  document.getElementById(input.id + "-error")?.remove();
}
function showIntakeError(input, message) {
  clearIntakeError(input);
  const fold = input.closest("details");
  if (fold) fold.open = true;
  const error = document.createElement("span");
  error.className = "tr-error"; error.id = input.id + "-error"; error.textContent = message;
  input.closest("label").append(error);
  input.setAttribute("aria-invalid","true"); input.setAttribute("aria-describedby",error.id);
}
function resetDraftForm() {
  $("#intake-form").reset(); editKey = null;
  $("#intake-options").open = false;
  for (const input of $("#intake-form").querySelectorAll("[aria-invalid]")) clearIntakeError(input);
  $("#cancel-draft").hidden = true;
  showVinMatches(); syncIntakeActions();
}
function clearIntakeSession() { drafts = []; $("#intake-search").value = ""; resetDraftForm(); }
function populateDraft(data) {
  const fields = $("#intake-form").elements;
  for (const key of ["vin","customer","phone","email","language","jobType","preset","exception"]) fields[key].value = data[key] || "";
  fields.consent.value = data.consent || "";
  showVinMatches(); $("#cancel-draft").hidden = false; syncIntakeActions();
}
function fillSample() {
  const index = sampleNumber++;
  const [vehicle, customer, language] = intakeExamples[index % intakeExamples.length];
  const vin = exampleVIN(200000 + index);
  sampleModels.set(vin,vehicle);
  for (const input of $("#intake-form").querySelectorAll("[aria-invalid]")) clearIntakeError(input);
  populateDraft({vin,customer,language,phone:"(661) 555-" + String(150 + index % 48).padStart(4,"0")});
  announce(msg("in.sampleFilled"));
}
function stageVehicle(event) {
  event.preventDefault();
  if (!actor?.intake) return;
  const f = $("#intake-form").elements;
  for (const input of $("#intake-form").querySelectorAll("[aria-invalid]")) clearIntakeError(input);
  const vin = currentVin(), matches = openVinMatches(vin), errors = [];
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) errors.push([f.vin,t("err.vin")]);
  else if (drafts.some(d => d.vin === vin && d.key !== editKey)) errors.push([f.vin,t("err.vinListed")]);
  else if (matches.length && !actor.manage) errors.push([f.vin,t("err.vinOpen")]);
  else if (matches.length && !f.exception.value.trim()) errors.push([f.exception,t("err.exception")]);
  if (!f.customer.value.trim()) errors.push([f.customer,t("err.customer")]);
  const phone = f.phone.value.trim(), digits = phone.replace(/\D/g,"");
  if (!/^[+\d()\s.-]+$/.test(phone) || digits.length < 10 || digits.length > 15) errors.push([f.phone,t("err.phone")]);
  if (f.email.validity.typeMismatch) errors.push([f.email,t("err.email")]);
  if (errors.length) {
    showVinMatches(); errors.forEach(([input, message]) => showIntakeError(input,message)); errors[0][0].focus(); return;
  }
  const data = { key: editKey ?? ++draftKey, vin, vehicle: sampleModels.get(vin) || orders.find(o => o.vin === vin)?.vehicle,
    customer: f.customer.value.trim(), phone, email: f.email.value.trim(), language: f.language.value, jobType: f.jobType.value, preset: f.preset.value, consent: f.consent.value,
    exception: matches.length ? f.exception.value.trim() : "", reviewed: matches.map(o => o.id).join(",") };
  if (editKey === null) drafts.push(data);
  else drafts[drafts.findIndex(d => d.key === editKey)] = data;
  resetDraftForm(); renderIntake(); f.vin.focus();
  announce(tn("in.listUpdated", drafts.length));
}
function renderIntake() {
  $("#draft-count").textContent = drafts.length;
  $("#draft-list").innerHTML = drafts.length ? drafts.map(d => {
    const ending = d.vin.slice(-6);
    const tags = [d.jobType ? jobTypeText(d.jobType, "label") : "", d.language ? languageAutonyms[d.language] : "", d.preset ? presetName(d.preset) : lifeName("unrouted")].filter(Boolean).join(" · ");
    return '<div class="draft-row"><div class="draft-info"><strong>' +
      escapeText(d.vehicle || t("vehicle.ending", { vin: ending })) + '</strong><span>' + escapeText(d.customer) + ' · ' + escapeText(d.phone) +
      '</span><span class="meta">' + escapeText(d.vin) + '</span><small>' + escapeText(tags) +
      '</small></div><div class="draft-tools"><button type="button" class="icon-button" data-edit="' + d.key + '" aria-label="' + escapeText(t("in.editAria", { vin: ending })) +
      '">' + icon("pencil") + '</button><button type="button" class="icon-button" data-remove="' + d.key + '" aria-label="' + escapeText(t("in.removeAria", { vin: ending })) + '">' + icon("close") + '</button></div></div>';
  }).join("") :
    '<div class="batch-empty">' + icon("car") + '<strong>' + escapeText(t("in.empty")) + '</strong><p>' + escapeText(t("in.emptyHint")) + '</p></div>';
  syncIntakeActions();
  $("#save-batch").textContent = drafts.length ? tn("in.checkInN", drafts.length) : t("in.checkIn");
  const query = $("#intake-search").value.trim();
  $("#intake-history-title").textContent = query ? t("in.matching") : t("in.recent");
  const sorted = orders.filter(o => orderMatches(o,query)).sort((a,b) => b.opened - a.opened || b.id - a.id);
  $("#recent-intakes").innerHTML = orderTable((query ? sorted : sorted.slice(0,5)).map(order => ({order})), t("in.noMatch"));
}
function checkInBatch() {
  if (!actor?.intake || !drafts.length) return;
  const f = $("#intake-form").elements;
  if (draftInProgress()) {
    announce(msg("in.finishCurrent")); f.vin.focus(); return;
  }
  const pending = drafts.find(d => {
    const matches = openVinMatches(d.vin).map(o => o.id).join(",");
    return matches && (!actor.manage || !d.exception || matches !== d.reviewed);
  });
  if (pending) { editDraft(pending); announce(msg("in.reviewVin")); return; }
  const time = shopNow();
  const created = drafts.map((d, i) => {
    const order = createRepair(nextOrderNumber + i,d,actor.name,time);
    if (d.exception) addEvent(order,msg("ev.separate",{ ids: d.reviewed, reason: d.exception }),actor.name,time);
    return order;
  });
  orders.push(...created); nextOrderNumber += created.length;
  drafts = []; $("#intake-search").value = ""; redraw();
  announce(msg("in.checkedIn", { list: created.map(o => "RO-" + o.id).join(", ") }));
  $("#recent-intakes .table-open")?.focus();
}
function editDraft(d) {
  resetDraftForm(); editKey = d.key; populateDraft(d); $("#car-vin").focus();
  $("#intake-options").open = Boolean(d.email || d.language || d.jobType || d.preset || d.consent);
}
function buildIntakeOptions() {
  const f = $("#intake-form").elements, preset = f.preset.value, jobType = f.jobType.value;
  $("#car-preset").innerHTML = presetOptions(t("in.assignLater"));
  $("#car-job-type").innerHTML = jobTypeOptions();
  f.preset.value = preset; f.jobType.value = jobType;
  $("#checkin-tasks").innerHTML = activityTaskList("checkin");
}
function initializeIntake() {
  $("#intake-search").addEventListener("input",renderIntake);
  buildIntakeOptions();
  $("#intake-form").addEventListener("submit",stageVehicle);
  $("#intake-form").addEventListener("input", e => {
    if (e.target.hasAttribute("aria-invalid")) clearIntakeError(e.target);
    if (e.target.name === "vin") { $("#car-exception").value = ""; showVinMatches(); }
    $("#cancel-draft").hidden = false; syncIntakeActions();
  });
  $("#intake-form").addEventListener("change", syncIntakeActions);
  $("#fill-sample").addEventListener("click",fillSample);
  $("#cancel-draft").addEventListener("click",() => { resetDraftForm(); $("#car-vin").focus(); });
  $("#save-batch").addEventListener("click",checkInBatch);
  $("#draft-list").addEventListener("click", e => {
    const edit = e.target.closest("[data-edit]"), remove = e.target.closest("[data-remove]");
    if (edit) {
      if (draftInProgress()) { announce(msg("in.saveFirst")); $("#car-vin").focus(); return; }
      editDraft(drafts.find(d => d.key === Number(edit.dataset.edit)));
    }
    if (remove) {
      const key = Number(remove.dataset.remove); drafts = drafts.filter(d => d.key !== key);
      if (editKey === key) resetDraftForm();
      renderIntake(); ($("#draft-list button") || $("#car-vin")).focus(); announce(msg("in.removed"));
    }
  });
}
