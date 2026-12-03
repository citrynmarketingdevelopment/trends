# Access, customer tracking, and messaging

This page specifies who can see a repair, who can change it, and which events can contact a customer. The rules apply to screens, downloads, background work, and direct API calls. The primary requirements are [department ownership](foundational-requirements.md#fr-04), [order records](foundational-requirements.md#fr-07), [repair grants](foundational-requirements.md#fr-09), [milestones](foundational-requirements.md#fr-10), [messaging](foundational-requirements.md#fr-11), and [security](foundational-requirements.md#fr-13).

## Confirmed access rules

Management authorizes individual employee enrollment, assigns department memberships, and grants capabilities. Enrollment requires a phone and accepts an optional email. Employees verify their approved phone once, set a password and sign in with that phone and password. Customers can sign in with either verified identifier. Staff use their own personal phones and stay signed in with no expiration. Managers can sign an employee out of all devices and must disable the account on the employee's last day. Any shared device still requires individual sessions and a visible sign-out action. Recheck the current account, shop scope, and relevant capability on each staff action. Stage changes also require current department ownership. The audit entry identifies the employee who acted.

| Actor or capability | May read | May act |
| --- | --- | --- |
| Production employee | Ordinary production history and internal repair gallery across shop jobs | Start, hold, resume, or complete the current stage and upload repair photos when authorized in its active department |
| Front desk or intake worker | Customer contact and intake records needed for the job | Check in a car, attach a published preset, record consent, handle verified invitations and pickups within granted permissions |
| Authorized document staff | Jacket photos in the corresponding order gallery | Add restricted jacket images. Read access to the ordinary gallery alone does not grant document access |
| Preset publisher | Presets and versions | Create or publish a shareable version. Only a separate management override changes an attached route |
| Authorized release reviewer | Repair record and release history | Record the final review after production completes. Department membership alone grants no release authority |
| Authorized customer publisher | Customer-safe preview and eligible repair photos | Publish approved updates and selected repair photos. Jacket images are ineligible |
| Manager or owner | Assigned shop's operations, workload, and audit history | Manage memberships, approve duplicate-order exceptions, configure operations, and reroute with a recorded reason. Document access and release authority are explicit capabilities |
| Front desk messaging staff | Private reply queue and contact data needed for follow-up | Confirm the repair, contact the customer, and record callback disposition |
| Verified customer | Published timeline, approved history and photos on individually granted orders | Sign in and claim an authorized order. Staff notes, message triage, galleries of internal photos, jackets, and employee details stay private |

Roles can overlap. Use the employee's effective capabilities for each action. A person may complete production work and then perform a separate release review when they hold both permissions. Private attachment access is checked on the original, thumbnail, and download paths. A repair photo approved on one order remains tied to that order and its verified customers. See the [data and API contracts](data-and-api.md).

## Confirmed customer claim and recovery flow

Management supplied department memberships for individual workers. Grant intake, management, publication, document and final-release capabilities separately during enrollment. In particular, a QC membership alone cannot authorize pickup readiness. A dealership contact can approve work and arrange delivery through Office. Listing that person for billing does not grant an organization access to the tracker or enroll the contact in automated texts. [Bakersfield operations](shop-departments-and-staff.md)

1. At check-in the front desk records the VIN, customer name, and required phone. Email and preferred language (English or Spanish) are optional. Read the verbal consent script in the customer's language. If the customer gives verbal permission for repair texts, record the choice for this contact and purpose. A permitted invitation refers to exactly one order and can precede workflow assignment.
2. The customer opens the invitation and signs in with a verified phone or verified email, or registers an account. Verification of the chosen identifier authenticates the account. The server also checks the invitation and evidence binding the person to the intended repair, including verification of the invited phone or the desk-assisted claim. An email sign-in by itself cannot redeem a forwarded repair invitation. Each additional visit requires its own grant.
3. For customers who cannot receive SMS, staff verify identity at the desk and issue an in-person claim code for that order. The customer uses a verified email to claim it. A customer who declines progress texts can still access the portal.
4. Keep contact details on an order separate from verified sign-in identifiers. To add or replace an identifier, authenticate the account holder or complete staff-assisted recovery, then verify the new destination. If a phone or email is shared, reassigned, or already bound to another account, use a different verified identifier or refer the person for identity review. Never grant access to both people through an ambiguous identifier.

**Proposed implementation.** Keep invitation and desk claim secrets single-use, expiring and protected at rest. Redeem once in a transaction and enforce the order grant on every customer request. Apply verification attempt limits and omit codes, bearer links, and message bodies from general application logs. Management must approve identity-check procedures, expiration windows and retention settings. See [open questions](open-questions.md).

## Confirmed milestone and notification rules

A customer-facing milestone is an approved public description of progress with its own order, display label, sequence and publication time. It can represent several stages or an event outside any department. The portal shows completed public milestones, the current public milestone, and approved upcoming milestones. Internal stage names, predicted finish dates, holds, override reasons, and failed inspections do not become public text automatically.

| Trigger | Customer experience | Shop effect |
| --- | --- | --- |
| Check-in is saved | An eligible customer receives the order invitation. The tracker can show check-in before there is a department route | The order can wait for a workflow |
| Department receives a car | Publish a milestone only when an approved rule maps that change to a public update | Add the car to the queue. Notify eligible department members in-app and by text according to staff preferences |
| Public milestone is reached | Publish the approved update. Queue one progress text per eligible customer for that occurrence | Record which event produced it |
| Hold, overdue stage or failed release | Keep the latest valid public progress. An authorized publisher can approve a customer-safe update | Record the reason internally and notify management of overdue work or failed review in-app and by eligible staff text |
| Final review passes | Publish pickup readiness and queue the consented pickup notice | Move the order to `READY_FOR_PICKUP`. A department's completion alone cannot trigger this notice |
| Management withdraws readiness before pickup | Remove the current pickup-ready indication and cancel its unsent notice. Front desk follows up if readiness may have been communicated | Preserve prior events. Require a fresh passing review and a new readiness event after rework |
| Front desk records pickup | Show delivery in the authorized repair history | Record the handover. Additional SMS requires an approved messaging rule |

**Illustrative example.** Bodywork and Prep could both display as *Body work underway*. Moving from Bodywork into Prep could leave that public milestone unchanged. Reaching a configured *Refinishing* milestone could publish a new update and queue a single progress text. Management selects the shop's labels and triggers.

If several internal events map to the same public milestone occurrence, publish it once for that repair. A correction or a later release pass can produce a genuinely new public event. Keep its identity and publication history distinct from a replay of the original event.

## Core automated SMS and inbound follow-up

**Confirmed MVP.** Trends operates its own Signal House business sender. At check-in, read the selected English or Spanish script and record the respondent’s name and answer. The intake receipt binds the signed-in collector, time, phone, repair and exact script text, language and version. A declined or unasked response creates no invitation. Track changes in consent and staff alert preferences. A request for a sign-in code or an ordinary inbound question does not enroll a person in repair texts. Source the approved sender wording, evidence requirements and opt-out instructions from Trends' sender configuration. [Signal House sender prerequisites](https://app2.signalhouse.io/docs/messages)

Every customer and staff message template exists in English and Spanish. Send in the recipient's preferred language, defaulting to English. Send only template versions Trends has approved ([OP-16](open-questions.md)). Configure Spanish opt-out and help keywords and replies with the sender settings approved under OP-04. Until a Spanish stop phrase is recognized automatically, the desk applies it as an ordinary-language stop request. [FR-16](foundational-requirements.md#fr-16)

For employee assignment and exception texts, record the worker's permission and preferences separately from phone enrollment for sign-in. The in-app queue is available even when the employee cannot receive alerts by text. **Proposed implementation.** Because staff alerts go to personal phones, send them only during configured shop hours by default. Trends should confirm this with its HR adviser for hourly employees.

1. **Send from a committed event.** An order change records its notification intent durably. Check recipient, current consent, suppression, and whether the milestone or invitation is still valid immediately before dispatch. An SMS failure leaves the underlying repair action intact. Staff can see failed delivery and use the shop follow-up process.
2. **Verify incoming requests.** Validate the provider signature before changing any state. Record an incoming message once, including its provider message ID and receiving sender. Duplicate callbacks must preserve a single opt-out or callback task. Delivery updates for an outbound message are separate from inbound customer replies. [Signal House webhook events](https://app2.signalhouse.io/docs/webhooks)
3. **Apply opt-outs first.** Persist the sender/recipient suppression immediately and prevent pending and subsequent dispatches to the suppressed destination. Honor the configured provider's opt-out and help handling. An explicit stop request in ordinary language also needs prompt suppression by the desk. When Signal House has already sent a keyword confirmation, the application records the event once. Restore messaging only through the approved opt-in process.
4. **Identify the audience.** Process a staff keyword or photo only in an authorized employee conversation as described below. Ordinary customer replies create a monitored front-desk callback task. Link the task to a repair only on an unambiguous match. For a shared or unknown number, the desk verifies the customer and repair, follows up by phone and records the disposition. Customer messages carry no stage or publication authority.
5. **Reconcile delivery.** Keep the logical notification, recipient, channel, event occurrence, attempts, provider ID when known, and outcome. Retries of a known success must not resend. Reconcile an ambiguous provider outcome before attempting another delivery. Support staff can investigate a failed invitation without creating another repair.

**Expanded scope.** A two-way front-desk inbox adds threaded conversations, in-app SMS composition and replies, and agent assignment. The MVP callback queue handles incoming requests and opt-outs. Management must designate who monitors it and how work awaiting a callback passes to the next shift. See [open questions](open-questions.md).

**Illustrative message copy, pending client approval.** A check-in invitation could read “Trends Collision Center has checked in your vehicle. View your repair progress at [secure invitation link]. Reply STOP to unsubscribe.” A pickup notice could read “Trends Collision Center has completed final review. Your vehicle is ready for pickup. Contact the front desk to arrange collection.” Substitute approved sender wording, links, and instructions before use.

**AI-drafted Spanish copy, pending Trends approval (OP-16).** “Trends Collision Center registró su vehículo. Vea el progreso de su reparación en [enlace seguro de invitación]. Responda STOP para no recibir más mensajes.” “Trends Collision Center completó la revisión final. Su vehículo está listo para recoger. Comuníquese con la recepción para coordinar la entrega.”

## Department texts and photo replies

**MVP requirement.** A committed queue entry creates one assignment alert for each enabled member of the receiving department who is eligible for that channel. This includes the first routed stage, a handoff and a newly queued rework visit. A hold, resume or notification retry on the same visit creates no new assignment. Recheck membership, verified phone, opt-in, suppression, alert preferences and current visit before sending. The app link opens that order after staff sign-in and an access check. Keep customer names, phone numbers, full VINs and internal notes out of alerts.

**Proposed conversation.** Each recipient gets a short reference for that stage occurrence. Examples below use `K7M4`. English and Spanish keywords are case-insensitive. A confirmation uses a fresh, single-use reference bound to the proposed destination and order version. Final wording, reply windows and shop hours need Trends approval. [Open decisions](open-questions.md)

| What the employee sees or sends | What happens |
| --- | --- |
| “Trends · New in Paint. RO-2142, Mazda CX-5. Open [staff link] or reply WORK K7M4.” | The employee can open the vehicle on their phone or start the queued visit by text. Spanish draft — “Trends · Nuevo en Pintura. RO-2142, Mazda CX-5. Abre [enlace] o responde TOMAR K7M4.” |
| `WORK K7M4` / `TOMAR K7M4` | Start the queued visit. Acknowledge the vehicle and give the next keyword. Any other eligible team member can continue under their own identity. |
| `NEXT K7M4` / `PASAR K7M4` | For work in progress, name the vehicle, destination and any unchecked tasks. Ask for confirmation, e.g. “Send RO-2142 to Detail? Reply SEND T8Q2.” An Office approvals/parts visit directs the worker to its required app check. |
| `SEND T8Q2` / `ENVIAR T8Q2` | Recheck the exact visit, version, confirmed destination and employee. Commit one handoff and acknowledge where the car went. The last stage goes to final release review. A hold, Office approvals/parts confirmation, reroute, release decision or pickup needs its corresponding app action. |
| Photo with the caption `PHOTO K7M4` / `FOTO K7M4` | Validate and compress each photo and attach it to this order’s staff gallery. Acknowledge the saved image count and RO after processing. A photo reply leaves the stage as it was. |

A text thread can contain several vehicles. Bind the reference to the employee, enrolled number, receiving sender, shop, repair and visit. A bare keyword prompts for a reference. For a picture without a usable caption from an eligible employee, hold the upload privately and ask which visit it belongs to. Include an upload reference in that prompt so two pending pictures can be distinguished. Expire unclaimed uploads. Never choose the last vehicle texted. A shared or reassigned number, expired reference, changed stage or revoked membership requires the signed-in app or fresh verification. Sign-out of all devices also invalidates outstanding staff reply contexts.

Opt-out, opt-in and help handling takes priority over every command, including messages with media. Reserve the sender’s approved stop, help and re-enrollment keywords in both languages. Confirm each keyword and automatic reply on the registered number. Treat a remaining staff message with media as a photo submission, even if its caption contains a stage keyword. Ordinary customer replies and customer-sent pictures follow the desk callback procedure. The employee texting channel accepts ordinary repair photos only. Capture paperwork through the restricted jacket flow. [Webhook and gallery contracts](data-and-api.md#staff-sms-and-mms)

## Verification

Use two repairs with the same VIN on different visits, two customers sharing one number, a revoked employee session, an opted-out customer, and a duplicate Signal House event. Verify that each customer sees only released material on granted repairs, internal work retains its actual staff author, and the desk receives one actionable follow-up for an ordinary reply. See [acceptance criteria](acceptance-criteria.md) and [shop procedures](shop-procedures.md).

[Project README](../../README.md)
