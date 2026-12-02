// Illustrative snapshots for the offline guide. Public updates have their own publication times.
const publishedUpdates = {
  checkin: { title: "Checked in", time: "Mon 8:10 AM", copy: "We’ve checked in your vehicle.", next: "No action needed." },
  body: { title: "Body work underway", time: "Mon 9:00 AM", copy: "Body repairs are underway.", next: "No action needed." },
  paint: { title: "Refinishing", time: "Tue 10:35 AM", copy: "Your repair has reached refinishing.", next: "No action needed." },
  ready: { title: "Ready for pickup", time: "Wed 2:15 PM", copy: "Your vehicle has passed final review.", next: "Call the front desk to arrange collection." },
  pickup: { title: "Picked up", time: "Thu 9:05 AM", copy: "We’ve recorded your pickup.", next: "You can view the approved history for this visit." }
};

// Each step references the last published customer update, even when only staff work changes.
const repairWalkthrough = [
  {
    id: "walk-intake", title: "Vehicle checked in", time: "Mon 8:10 AM", order: "Awaiting Workflow", stage: "Unassigned",
    event: "Alex at the front desk saved the VIN, customer name and phone. Email was left blank. The repair has its own empty route revision.",
    action: "An authorized intake worker can attach a published workflow preset.",
    message: "Verbal consent recorded in this example. The invitation for this repair can be queued now.", published: "checkin", check: "01"
  },
  {
    id: "walk-routed", title: "Workflow attached", time: "Mon 8:30 AM", order: "In Production", stage: "Bodywork · Queued",
    event: "Alex attached Bodywork → Paint. This order keeps its copy of the preset version. Bodywork received the first queue entry.",
    action: "Any authorized Bodywork worker can start this stage.",
    message: "Eligible Bodywork staff receive an assignment alert. This routing event has no public update.", published: "checkin", check: "02"
  },
  {
    id: "walk-repair", title: "Bodywork started", time: "Mon 9:00 AM", order: "In Production", stage: "Bodywork · In progress",
    event: "Tony started Bodywork. The stage belongs to the department and the activity history identifies Tony.",
    action: "An authorized Bodywork worker can place a hold or complete the work.",
    message: "The approved body-work milestone publishes once and queues one text for each eligible recipient.", published: "body", check: "04"
  },
  {
    id: "walk-hold", title: "Waiting for a part", time: "Mon 11:20 AM", order: "In Production", stage: "Bodywork · On hold",
    event: "Hugo recorded a missing bracket. Bodywork keeps the stage and its hold start time.",
    action: "An authorized Bodywork worker can resolve the hold when the part arrives. Completion requires resuming first.",
    message: "The hold is internal. The customer’s last published time stays at 9:00 AM.", published: "body", check: "03"
  },
  {
    id: "walk-paint", title: "Handoff to Paint", time: "Tue 10:35 AM", order: "In Production", stage: "Paint · In progress",
    event: "Hugo resumed and completed Bodywork. Two completion requests produced one Paint queue entry. JJ then started Paint.",
    action: "Any authorized Paint worker can complete this visit. Bodywork-only staff can read its production history.",
    message: "The approved refinishing milestone publishes once for this visit.", published: "paint", check: "05"
  },
  {
    id: "walk-review", title: "Final review requested", time: "Tue 3:40 PM", order: "Awaiting Final Release", stage: "No active department",
    event: "JJ completed the last Paint stage. The order entered the release queue.",
    action: "A worker with release permission performs the shop’s physical checks and records a pass, a pass with a minor correction they fixed themselves, or a failure that needs department rework.",
    message: "Pickup messaging waits for a current passing review.", published: "paint", check: "06"
  },
  {
    id: "walk-failed", title: "Release review failed", time: "Tue 4:00 PM", order: "Awaiting Final Release", stage: "No active department",
    event: "Maya recorded a finish defect during the physical inspection. Management received an internal alert.",
    action: "An authorized manager records a reason and routes the repair back to Paint.",
    message: "The review reason stays in the shop record. The last public update still reads Refinishing.", published: "paint", check: "06"
  },
  {
    id: "walk-rework", title: "Paint rework", time: "Wed 8:30 AM", order: "In Production", stage: "Paint · In progress · Visit 2",
    event: "The manager added a new Paint visit with a correction reason. JJ started it. The original visit and its photos retain their history.",
    action: "An authorized Paint worker completes this new visit and sends the order for a fresh review.",
    message: "This internal correction keeps the same public milestone and publication time.", published: "paint", check: "06"
  },
  {
    id: "walk-fresh-review", title: "Rework completed", time: "Wed 2:00 PM", order: "Awaiting Final Release", stage: "No active department",
    event: "JJ completed the second Paint visit. A fresh release decision is due.",
    action: "Maya can record the new review with release authority. An employee who did the work may review separately if authorized.",
    message: "The pickup notice still awaits a pass.", published: "paint", check: "06"
  },
  {
    id: "walk-ready", title: "Release approved", time: "Wed 2:15 PM", order: "Ready for Pickup", stage: "No active department",
    event: "Maya recorded a passing review for the current repair revision. The desk can arrange collection.",
    action: "The front desk records pickup when the customer takes the vehicle.",
    message: "Publish pickup readiness and queue one pickup text for this occurrence. Recheck consent, suppression and current readiness before sending.", published: "ready", check: "06"
  },
  {
    id: "walk-delivered", title: "Pickup recorded", time: "Thu 9:05 AM", order: "Delivered", stage: "No active department",
    event: "Alex confirmed the billing paperwork and delivery sign-off and recorded the physical handover. The audit history identifies the employee and time.",
    action: "A later visit starts a new repair order with its own route, photos and access.",
    message: "The customer can see delivery in this order’s history. An additional text requires an approved rule.", published: "pickup", check: "10"
  }
];

function buildWalkthrough() {
  const template = document.querySelector("#walk-template");
  const container = document.querySelector("#walk-steps");
  const milestones = Object.keys(publishedUpdates);
  for (const step of repairWalkthrough) {
    const fragment = template.content.cloneNode(true);
    const article = fragment.querySelector("article");
    const update = publishedUpdates[step.published];
    const current = milestones.indexOf(step.published);
    article.id = step.id;
    article.dataset.view = step.title;
    const fields = { ...step, publicTime: update.time, publicNext: update.next, publicCopy: update.copy };
    for (const node of article.querySelectorAll("[data-field]")) node.textContent = fields[node.dataset.field];
    const timeline = article.querySelector("ol");
    for (const [index, key] of milestones.entries()) {
      const item = document.createElement("li");
      const name = document.createElement("strong");
      // Before the pass the upcoming milestone describes collection, never current readiness.
      name.textContent = key === "ready" && index > current ? "Pickup arrangements" : publishedUpdates[key].title;
      const state = document.createElement("span");
      state.className = "tr-secondary";
      if (index < current || step.published === "pickup") {
        item.dataset.state = "complete";
        state.textContent = "Complete";
      } else if (index === current) {
        item.setAttribute("aria-current", "step");
        state.textContent = "Current";
      } else {
        state.textContent = "Upcoming";
      }
      item.append(name, state);
      timeline.append(item);
    }
    const check = article.querySelector("[data-check]");
    check.href = "../wiki/acceptance-criteria.md#at-" + step.check;
    check.textContent = "Acceptance check AT-" + step.check;
    container.append(fragment);
  }
}
