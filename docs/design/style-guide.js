// Offline guide only. All example records and responses are illustrative.
buildWalkthrough();

const signIn = document.getElementById("phone-sign-in");
const intake = document.getElementById("intake");
const openVin = "1M8GDM9AXKP042788";
const sampleContact = { vin: "1HGCM82633A004352", customerName: "Casey Lane", phone: "(661) 555-0142" };

function copyExample(source, id, title) {
  const form = source.cloneNode(true);
  form.id = id;
  form.dataset.view = title;
  for (const node of form.querySelectorAll("[id], label[for]")) {
    if (node.id) node.id = id + "-" + node.id;
    if (node.htmlFor) node.htmlFor = id + "-" + node.htmlFor;
  }
  form.setAttribute("aria-labelledby", form.querySelector("h3").id);
  source.after(form);
  return form;
}

for (const [id, title, overrides] of [
  ["intake-open-vin", "Open VIN review", { vin: openVin }],
  ["intake-email-error", "Invalid optional email", { email: "casey@" }],
  ["intake-phone-error", "Rejected intake phone", { phone: "x1" }]
]) {
  const form = copyExample(intake, id, title);
  form.querySelector("h3").textContent = title;
  for (const [name, value] of Object.entries({ ...sampleContact, ...overrides })) {
    form.elements[name].defaultValue = value;
  }
  form.querySelector('[type="reset"]').textContent = "Reset example";
}
function configureChannel(form, channel) {
  for (const radio of form.elements.channel) {
    radio.defaultChecked = radio.value === channel;
    radio.checked = radio.defaultChecked;
  }
  for (const fields of form.querySelectorAll("[data-channel]")) {
    const active = fields.dataset.channel === channel;
    fields.hidden = !active;
    const input = fields.querySelector("input");
    input.disabled = !active;
    input.required = active;
    if (!active) setError(input, "");
  }
}
configureChannel(signIn, "phone");

let responseTimer;
const groups = [...document.querySelectorAll("[data-group]")];
function display(group, id) {
  const picker = group.querySelector("[data-picker]");
  picker.value = id;
  const activePanel = document.getElementById(id).closest("[data-view]");
  for (const panel of group.querySelectorAll("[data-view]")) panel.hidden = panel !== activePanel;
  if (activePanel === signIn) {
    configureChannel(signIn, id === "email-sign-in" ? "email" : "phone");
    signIn.querySelector('[role="status"]').textContent = "";
  }
  group.querySelector("[data-permalink]").setAttribute("href", "#" + id);
  const previous = group.querySelector("[data-prev]");
  if (previous) {
    previous.disabled = picker.selectedIndex === 0;
    group.querySelector("[data-next]").disabled = picker.selectedIndex === picker.length - 1;
    group.querySelector("[data-progress]").textContent = "Event " + (picker.selectedIndex + 1) + " of " + picker.length;
  }
}

// Changing a specimen never submits data or puts field values into the URL.
function showExample(id, { focus = false, replace = false } = {}) {
  const panel = document.getElementById(id)?.closest("[data-view]");
  if (!panel) return;
  clearTimeout(responseTimer);
  display(panel.closest("[data-group]"), id);
  if (location.hash !== "#" + id) {
    history[replace ? "replaceState" : "pushState"](null, "", "#" + id);
  }
  if (focus) panel.focus();
}
function followFragment() {
  clearTimeout(responseTimer);
  const target = document.getElementById(location.hash.slice(1));
  if (!target) {
    if (!location.hash) {
      for (const group of groups) display(group, group.querySelector("[data-view]").id);
    }
    return;
  }
  const panel = target.closest("[data-view]");
  if (panel) {
    display(panel.closest("[data-group]"), target.id === "email-sign-in" ? target.id : panel.id);
    panel.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  }
}
for (const group of groups) {
  const picker = group.querySelector("[data-picker]");
  for (const panel of group.querySelectorAll("[data-view]")) {
    if (!panel.hasAttribute("aria-labelledby")) panel.setAttribute("aria-label", panel.dataset.view);
    picker.add(new Option(panel.dataset.view, panel.id));
    if (panel === signIn) picker.add(new Option("Email sign-in", "email-sign-in"));
  }
  display(group, picker.options[0].value);
  group.querySelector("[data-tools]").hidden = false;
  function selectExample() {
    const rendered = group.querySelector("[data-permalink]").hash;
    if ("#" + picker.value !== rendered) showExample(picker.value);
  }
  picker.autocomplete = "off";
  picker.addEventListener("input", selectExample);
  picker.addEventListener("change", selectExample);
  for (const button of group.querySelectorAll("[data-prev], [data-next]")) {
    button.addEventListener("click", () => {
      const offset = button.hasAttribute("data-next") ? 1 : -1;
      showExample(picker.options[picker.selectedIndex + offset].value);
      if (button.disabled) picker.focus();
    });
  }
}
window.addEventListener("hashchange", followFragment);
// History traversal can restore a native select after the panels have already rendered.
function reconcileRestoredPickers() {
  requestAnimationFrame(() => {
    for (const group of groups) {
      const picker = group.querySelector("[data-picker]");
      picker.value = group.querySelector("[data-permalink]").hash.slice(1);
    }
  });
}
window.addEventListener("pageshow", reconcileRestoredPickers);
window.addEventListener("popstate", reconcileRestoredPickers);

document.addEventListener("click", event => {
  const button = event.target.closest("button[data-request], button[data-open]");
  if (!button) return;
  if (button.dataset.open) {
    showExample(button.dataset.open, { focus: true });
    return;
  }
  showExample(button.dataset.request, { focus: true });
  responseTimer = setTimeout(() => showExample(button.dataset.result, { focus: true, replace: true }), 850);
});

signIn.addEventListener("change", event => {
  if (event.target.name === "channel") showExample(event.target.value + "-sign-in");
});

function fieldMessage(input) {
  const value = input.value.trim();
  if (input.type === "tel") {
    if (!value) return "Enter a phone number.";
    // Illustrate a field-level rejection. The production server validates regional dialing rules.
    const digits = value.replace(/\D/g, "");
    if (!/^\+?[\d ()\u002d.]+$/.test(value) || digits.length < 7 || digits.length > 15) {
      return "Enter a phone number we can call, for example (661) 555-0142.";
    }
  }
  if (input.type === "email") {
    if (!value && input.required) return "Enter your verified email address.";
    if (input.validity.typeMismatch) return "Enter an address like name@example.com" + (input.required ? "." : ", or leave this optional field blank.");
  }
  if (input.name === "vin") {
    if (!value) return "Enter the VIN from the vehicle.";
    if (!/^[A-HJ-NPR-Z0-9]{17}$/i.test(value)) return "Check the VIN against the vehicle. This sample uses a standard 17-character VIN. The shop’s nonstandard VIN procedure is pending.";
    if (value.toUpperCase() === openVin) return "An open order uses this VIN. Review the existing job or ask a manager to approve a separate order with a reason.";
  }
  if (input.name === "customerName" && !value) return "Enter the customer’s name.";
  return "";
}

function setError(input, message) {
  const id = input.id + "-feedback";
  let error = document.getElementById(id);
  if (!message) {
    error?.remove();
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
    return;
  }
  if (!error) {
    error = document.createElement("p");
    error.id = id;
    error.className = "tr-error";
    input.after(error);
  }
  error.textContent = message;
  input.setAttribute("aria-invalid", "true");
  input.setAttribute("aria-describedby", id);
}

for (const form of document.querySelectorAll("#forms form")) {
  form.noValidate = true;
  const status = form.querySelector('[role="status"]');
  const fields = [...form.querySelectorAll("input.tr-control")];
  const verification = form === signIn;
  const check = verification ? "09" : form.id === "worker" ? "04" : "01";
  const reference = document.createElement("a");
  reference.href = "../wiki/acceptance-criteria.md#at-" + check;
  reference.textContent = "Acceptance check AT-" + check;
  const refs = document.createElement("p");
  refs.className = "guide-refs";
  refs.append(reference);
  form.append(refs);

  function initialState() {
    status.textContent = "";
    for (const input of fields) setError(input, form.id.startsWith("intake-") ? fieldMessage(input) : "");
  }
  initialState();
  form.addEventListener("reset", () => requestAnimationFrame(initialState));
  form.addEventListener("input", event => {
    status.textContent = "";
    const input = event.target;
    if (input.getAttribute("aria-invalid") === "true") setError(input, fieldMessage(input));
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    for (const input of fields) setError(input, input.disabled ? "" : fieldMessage(input));
    const invalid = fields.find(input => !input.disabled && input.hasAttribute("aria-invalid"));
    if (invalid) {
      status.textContent = "Review the marked fields. Your other entries are still here.";
      invalid.focus();
      return;
    }
    if (verification) {
      showExample(form.elements.channel.value + "-code-sent", { focus: true });
    } else {
      status.textContent = form.id === "worker" ? "Sample enrollment accepted under manager authorization. Email is optional." : "Sample intake accepted. The repair is Awaiting Workflow.";
    }
  });
}

followFragment();

