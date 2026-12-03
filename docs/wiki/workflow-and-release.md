# Workflow and final release

**Confirmed requirements.** A repair order represents one shop visit. Its lifecycle, its department work, and its published customer milestones answer different questions. This page defines how those records change together. The [foundational requirements](foundational-requirements.md) govern the behavior. The status codes below are the **proposed implementation** vocabulary used throughout the wiki.

## Repair order lifecycle

| Order status | What the shop sees | What moves the order forward |
| --- | --- | --- |
| `AWAITING_WORKFLOW` — Awaiting Workflow | The car is checked in, with no active department. Eligible customer onboarding can already begin. | An authorized intake worker attaches a published preset. Its first department receives the car. |
| `IN_PRODUCTION` — In Production | Exactly one department stage is active, including when the vehicle is on hold. | Completing the last stage moves the order to final release review. Earlier completions keep the order in production. |
| `AWAITING_FINAL_RELEASE` — Awaiting Final Release | Department work is finished. The order is in the release queue with no active department stage. | An authorized reviewer passes the release check, passes it after fixing a small issue (a minor correction), or records a failure for management to route to rework. |
| `READY_FOR_PICKUP` — Ready for Pickup | A reviewer has passed the current release review. The front desk can arrange collection. | The front desk records actual pickup and who recorded it. Before pickup, an authorized manager can withdraw readiness for a correction. |
| `DELIVERED` — Delivered | Pickup is recorded and this visit is historical. | A later visit starts a separate repair order. |

## Department stage transitions

**Confirmed requirement.** The shared queue belongs to the active department. An individually signed-in worker can act when authorized for that department and action. The current stage retains its department ownership during a hold. A manager's override is a separately authorized, reasoned action. Trends confirmed on 2026-12-01 that a car is never worked by two departments at once.

| Current stage state | Event | Result |
| --- | --- | --- |
| `UPCOMING` | Attach the route, or complete the immediately preceding stage | The next occurrence moves to `QUEUED` and receives an entry time. |
| `QUEUED` | Authorized worker starts work | Move to `IN_PROGRESS` and record who started it and when. |
| `QUEUED` or `IN_PROGRESS` | Authorized worker places a hold | Save the prior state, hold reason, actor, and start time. Move to `ON_HOLD`. |
| `ON_HOLD` | Authorized worker resolves the hold | Close the hold interval, record the actor, and return to the prior state. Completion requires resuming first. |
| `IN_PROGRESS` | Authorized worker completes this occurrence | Mark it `COMPLETED` with its exit time. Queue the next occurrence or move the order to final release review. |
| `COMPLETED` | Subsequent correction or return visit | Preserve the completed occurrence. Rework creates a new occurrence with its own times, photos, and history. |

**Proposed implementation.** A completion command names the order, occurrence, expected order version, and a retry key. The server checks current authorization and changes the stage, route position, audit history, and pending notifications in one transaction. A retry of the same accepted command yields the recorded outcome. A competing or stale command cannot complete the next occurrence. This holds when the same department appears twice on a route. See [data and API contracts](data-and-api.md).

An employee can start a queued visit or confirm an in-progress handoff through the department assignment text. Apply this table to both app and SMS commands, including when they arrive together. A held visit must be resumed and Office must record its approvals/parts check in the app. Each new queue entry alerts eligible members of the receiving department. The last handoff opens final release review. [Staff texting procedure](access-and-messaging.md#department-texts-and-photo-replies)

**Proposed implementation for configurable statuses.** Let management define shop labels against the lifecycle or stage state they describe. For example, *Waiting for parts* can be an internal status mapped to `ON_HOLD` and entered through the normal hold action. Off-site vendor work, such as alignment, glass or calibration, is rare. Record it the same way, as a hold labeled *At vendor* on the department that sent the car. The hold pauses that department's overdue clock. Keep a stable underlying state for permissions, timers, and transitions. Giving a status a customer-friendly name does not publish it or grant release authority.

## Presets, route revisions, and rework

The [Bakersfield reference sequence](shop-departments-and-staff.md#shop-process) supplies the catalog and typical activities. Intake precedes workflow assignment. Office approvals and parts can own a routed stage. Billing, readiness communication and actual delivery follow the order-level release rules. A repair can skip a department or visit it again. Where suspension or structural work affects alignment, schedule alignment after that work.

If QC discovers a defect during production, record a hold or an authorized correction. A reasoned management reroute closes the interrupted occurrence and any open hold, queues the responsible department, and returns the repair to a fresh QC visit before the remaining route. Include a new alignment visit first if the correction affects structural or suspension alignment. This correction keeps the order in production. A failed **final release review** instead keeps the order in the release queue until management assigns rework. **Pending client approval:** management's guide has QC return cars itself and has no separate review after Detail. [OP-13 and OP-14](open-questions.md) ask which inspection unlocks readiness and whether QC needs a manager to send a car back. Settle both before implementing this flow.

1. At intake the order owns an empty route revision. The first routed revision copies the selected preset version, including its ordered department occurrences. The shop can publish a later preset version without changing any attached route.
2. For an in-flight correction, a manager records a reason and creates a new order-owned revision. Preserve retained occurrence IDs and all historical events. Removed future occurrences drop out of the current revision. If a change interrupts active work, close that visit and any hold with the actual time and correction reason. Its history must distinguish interrupted work from completed work.
3. A reviewer with explicit release permission follows the shop's physical checks and records the result. The last worker may review the car if individually authorized. A dedicated QC department is optional, and completing its stage still leads to a separate review.
4. **Minor correction.** If the reviewer finds a small issue they can fix themselves, they fix it during the review and record a pass with a minor correction. The order goes straight to `READY_FOR_PICKUP` without a reroute or a new department visit. The correction stays internal and never appears on the customer tracker. Whether the reviewer must describe the fix and whether management is alerted are pending under [OP-15](open-questions.md).
5. A failed review records the reason and alerts management. Use it when the issue needs department work. The order stays `AWAITING_FINAL_RELEASE` until management assigns rework. The reroute creates a new stage visit and returns the order to `IN_PRODUCTION`. Rework completion requires a fresh release review. Only a current pass authorizes the ready milestone and its eligible pickup notification.
6. Before delivery, a manager can withdraw a prior pass and reroute with a reason. Invalidate the old readiness and suppress any unsent stale ready notice. Alert the front desk to follow up when a pickup notice may already have reached the customer. Preserve the original review and notification history.

## Measuring time

**Confirmed requirements.** Stage measurement starts at queue entry, including time spent waiting for a worker. End the measurement at completion or an audited interruption. For an open stage, use the observation time as the temporary endpoint. Keep the overall order duration from check-in through pickup visible separately, including time awaiting routing or release.

| Measure per stage visit | Calculation |
| --- | --- |
| Total elapsed | Wall-clock time between entry and exit or observation. |
| Configured shop hours | Time in that interval that overlaps the shop's configured working periods. |
| Hold duration | Wall-clock time covered by documented hold intervals within the visit. Clip open holds to observation time and count overlapping time once. |
| Time counted toward the limit | Configured shop hours less the hold time overlapping those working periods. |
| Overdue time | Positive excess of counted time over the department's configured limit. At the limit, excess is zero. Management can see the underlying wait and hold even when excess is zero. |

**Proposed implementation.** Store event instants and retain the relevant shop timezone, calendar, and threshold versions so historical calculations can be reproduced. For an active car entered manually at rollout, record its observed stage, known facts, and measurement start. Show unavailable earlier durations as unknown. Do not infer earlier check-in, stage entry, completed milestones, hours worked, or lateness from the preset. Count a partial observed interval only when identified as partial.

**Illustrative example.** Assume a week with no holiday or clock change, shop hours of 08:00–17:00 Monday through Friday, and a 90-minute Bodywork limit. A car queues Friday at 16:00, is held from Friday at 16:30 through Monday at 08:30, and exits Monday at 10:00. Total elapsed is 66 hours, configured shop time is 3 hours, and the hold spans 64 hours. One hour of the hold overlaps shop hours. The department uses 2 counted hours and is 30 minutes overdue. Actual calendars and limits are [pending client approval](open-questions.md).

## One repair on the board

**Illustrative example.** The desk checks in order A and records consent. The invitation can go out while A is awaiting its workflow. Attaching *Bodywork → Paint* activates Bodywork. Two Bodywork workers tap Complete on the same in-progress occurrence. Paint enters its queue once. The public tracker advances only if an approved customer milestone has been mapped to that event.

Paint finishes. The release reviewer finds a defect and records a failure. A manager adds a new Paint visit with a reason. The worker finishes that visit and, with explicit release permission, separately records a passing review. The front desk records pickup. Months later, the same VIN returns on order B. Order A keeps its own photos, times, review, and grants. If a family phone is linked to multiple possible repairs, an inbound reply waits for the front desk to identify the repair before attaching it.

Use the [shop procedures](shop-procedures.md) for staff actions, [access and messaging rules](access-and-messaging.md) for customer publication, and [acceptance criteria](acceptance-criteria.md) for verification.
