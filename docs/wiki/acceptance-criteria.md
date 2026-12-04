# Acceptance criteria and shop trial

Each scenario verifies a **confirmed requirement** in the [foundational specification](foundational-requirements.md). The test fixtures are **illustrative examples**. API and recovery exercises also verify the **proposed implementation** described in the linked contracts. Use [shop procedures](shop-procedures.md) for operator steps, [workflow and release](workflow-and-release.md) for expected transitions, and [data and API contracts](data-and-api.md) for server-side checks.

## Manager-led trial

Use a test environment, synthetic customers, and controlled message recipients. Set up front-desk, Bodywork, Paint, manager, and release-review test identities. Give one fictional Paint worker separate release permission and provide two individual Bodywork accounts for the simultaneous handoff. Use staff members' own phones, including at least one iPhone and one Android phone, for staff actions and a separate customer session for the tracker. Run one customer and one employee in Spanish.

Follow order A from three-field intake through *Bodywork → Paint*, a hold, a failed release review, rework, a passed review, and pickup. Exercise a second order for the same VIN on a later visit and a separate open job sharing a contact number. Record observed states, actors, event counts, visibility, timing values, and discrepancies. The manager signs off on the demonstrated shop flow. Engineering records the API, concurrency, messaging, and recovery test results for the same release.

### AT-01

On a 320px screen in English and Spanish, enter an invalid VIN and correct it. Expect a localized error, focus on VIN, retained customer details and a numbered confirmation. Submit the same open VIN concurrently and verify one new repair. Retrying the successful submission returns its original number. A delivered vehicle may return on a fresh order.

**Three-field intake and open-VIN review.** Save a valid VIN, name, and phone with no workflow, photo, or consent. Expect a unique repair order in Awaiting Workflow, an empty order-owned route, and no department assignment or invitation. Check in three repairs using the same customer phone, with yes, no and no answer. Only the yes produces an invitation in the delivery inbox. Verify each recorded answer against the named respondent, authenticated collector, time and exact versioned script. Repeat in English and Spanish with the script language different from the invitation language. Replay the yes and expect one invitation. Suppress the phone before dispatch and expect no delivery. Try a VIN already on an open order. The desk sees a review prompt, and only an authorized manager can approve a separate open order with a reason. Enter a known car already in production using the launch procedure. Verify its observed current stage, explicit invitation choice, and unknown earlier times. [FR-01](foundational-requirements.md#fr-01)

Omit email, then repeat with a valid optional email. Both intakes succeed with a valid required phone. Missing phone fails even with a valid email. An invalid nonblank email gets a field error. An older order with no email still opens, routes, and supports the existing eligible SMS flow. Adding an email to the repair does not create a verified sign-in identifier.

Repeat with each of the three job types and with job type blank. Classify an open order later. Verify that physical check-in evidence and insurer or dealer information do not become required digital fields. Classifying a dealership job grants no dealership tracker access and sends no automated invitation to its billing contact.

### AT-02

On 320px English and Spanish screens, check in two vehicles. Publish Paint → Detail → Paint, assign it to the first, and start its first visit as a Paint employee. Publish a Detail-only revision and assign it to the second. Verify the first vehicle retains all three occurrence IDs, its active queue, source version and history. The second queues directly in Detail. A repeated assignment queues once and a stale preview requests a fresh review. [Mobile tests](../../tests/e2e/route-presets.spec.ts) · [Database tests](../../tests/integration/routes.test.ts)

**Independent workflow versions.** Publish *Bodywork → Paint* and attach it to A. Edit the preset and attach the new version to another repair. A retains its original sequence and occurrence IDs. Have a manager change A's remaining path with a reason. Expect a new order revision, its original version still readable, and a fresh visit on any return to an earlier department. A worker without preset or override permission cannot publish or change the live route. [FR-02](foundational-requirements.md#fr-02)

Exercise a short path and a path through separate R&I Disassembly and Reassembly occurrences. In the Office approvals visit, confirm required approvals and parts before handoff or document the blocker. Exercise earlier Mechanical work and verify that alignment follows related structural or suspension work.

### AT-03

**Two distinct state machines.** Follow A through Awaiting Workflow, In Production, Awaiting Final Release, Ready for Pickup, and Delivered. Verify one active occurrence while in production and none in the other lifecycle states. Hold an in-progress visit and try to complete it. It stays held, the order stays In Production, and the next queue stays empty. Resume restores its prior state. Actual pickup requires a ready order and its own recorded action. [FR-03](foundational-requirements.md#fr-03)

### AT-04

On isolated staging, activate staff and recover their passwords in English and Spanish using the actual SMS body in the Signal House simulator. Confirm that a failed submission cannot produce a usable code. Reject expired and replayed codes. Match a consenting repair’s invite receipt to the provider message ID and verify the declined and unanswered cases under AT-01.

With three independent sessions, sign in on the original phone, approve a replacement as a same-shop manager, then recover on the new phone. Check immediate sign-out on the old phone, verification at the approved replacement, a new password, the same staff ID and normal sign-in afterward. Repeat in English and Spanish. Reject a different shop’s manager, an occupied number, an expired or superseded approval and reused proof.

In English and Spanish, open **Forgot password?** with an active, verified staff phone. Submit an expired code, then request a fresh code and replace the password. Replay the successful code and verify rejection. The previous device must lose access on its next request, the old password must fail and the new one must open the same queue. A setup code cannot authorize a reset.

In English and Spanish, activate an approved phone by SMS, set a password and open the department queue. Sign out and return with the phone and password. Expect one SMS challenge across both sessions. Expired codes, replayed setup proofs, wrong passwords and disabled accounts must fail. Concurrent password creation can issue only one first session.

Using independent manager and employee sessions, approve one employee with a department and desk access. Verify the manager’s identity on the enrollment and the employee’s identity on the intake. Department membership alone grants neither enrollment nor desk access. Repeat in Spanish. A revoked manager session must fail a repeated approval.

**Department access and individual attribution.** Have one Bodywork worker start the stage and another authorized Bodywork worker finish it. Verify both individual actors on the corresponding events. Have a Paint worker try to update Bodywork before handoff and a Bodywork-only worker try to update Paint after handoff, including via a direct request. Both attempts must leave the order unchanged. Remove a user's membership during a live session and verify the next write enforces the removal. [FR-04](foundational-requirements.md#fr-04)

Enroll an employee under manager authority with a phone and no email. Verify a missing phone is rejected even if email is present. An optional email does not grant staff sign-in. Confirm the approved phone and password resolve to the correct employee and department capabilities, including denial after revocation. Attempting worker signup without authorization grants no staff access.

Sign an employee in on a personal phone and verify the session remains valid after a simulated 90 days without sign-in. Sign the same employee in on a second phone. Have a manager choose **Sign out of all devices** and verify both phones are denied on their next request while the account stays enabled. Disable the account and verify that a new sign-in is refused. Verify that a signed-in employee can sign out of all their own devices.

Compare the configured queues to the [12-department roster](shop-departments-and-staff.md#department-roster). A test identity modeled on Tony can work Frame and Bodywork. One modeled on Ben can work either R&I queue when that queue owns the car. A QC membership or an Office membership alone cannot authorize final release, intake, billing disclosures or management overrides.

### AT-05

**Concurrent completion and replay.** Send two completions concurrently for the same in-progress occurrence from different eligible workers with the same observed order version. Repeat the accepted request after simulating a lost response. Expect exactly one completion, one next-queue entry, one handoff audit event, and one logical notification event per applicable rule. Verify the stale command cannot act on the new stage. Repeat with two adjacent occurrences of the same department. [FR-05](foundational-requirements.md#fr-05)

Match the audit actor to the employee whose phone received confirmation. Compare the published in-app recipients by employee ID with the eligible members of the receiving department.

Race an app handoff against a staff SMS confirmation. Replay the accepted inbound message, then deliver a delayed confirmation after a second visit to the same department. Expect one transition and one assignment per eligible recipient for the original queue entry. The later visit keeps its own reference.

### AT-06

**Release authority, rework, and pickup.** Finish the last visit on a route without QC. No ready notice is due. Verify a worker without release permission cannot pass the order. Record a failed paper inspection with a reason. The order awaits management reroute and no ready notice is queued. Complete a newly routed rework visit. The same employee who completed it can record a separate pass if authorized. Expect two attributable actions, current readiness, and one eligible ready notification. Repeat with a QC stage and verify its completion alone does not grant readiness. In a pre-pickup correction, withdraw readiness, verify pickup is blocked and the front desk is alerted, then require a fresh review. [FR-06](foundational-requirements.md#fr-06)

On another order, have the reviewer record a pass with a minor correction. Expect `READY_FOR_PICKUP` without a reroute or new stage visit, one readiness event, and one eligible ready notification. The correction and its note appear in the staff history and audit but never in the customer tracker or texts. A worker without release permission cannot record a minor correction.

Test QC → Detail → final release. Have QC flag a defect, route a reasoned correction to Bodywork as a manager, and verify a new QC visit precedes Detail. The original QC visit and hold retain their times. On a second order skip QC and verify final release is still required. Office can record physical delivery only after a current passing review.

### AT-07

**Per-order photos and repair history.** Add an optional jacket photo at intake and progress photos during production. Check the order, uploader, department, stage or intake context, and upload time. Verify authorized document staff can open the jacket in the order gallery and ordinary production staff can read the ordinary gallery. Customers see only media explicitly published for their granted order. Open a later order for the same VIN and verify photos, history, and permissions remain attached to the original visit. [FR-07](foundational-requirements.md#fr-07)

Upload a video and a non-image file and verify both are rejected with a field-level message. Add 200 photos to one order from a phone and verify the gallery pages through them without a count limit.

Send a large, rotated phone photo by MMS with the visit reference. Verify a correctly oriented, compressed gallery image, stripped GPS data, a thumbnail and the correct employee, order and visit. Replay a two-photo message and restart the worker mid-import. Expect one attachment per valid item, visible internally until explicitly published. Send a video and an unreadable image, then revoke the employee’s access before a pending image finishes. Failed items stay private and the stage stays put. [MMS contract](data-and-api.md#staff-sms-and-mms)

### AT-08

**Four distinct timing measures.** Run the Friday-to-Monday example in the [workflow timing rules](workflow-and-release.md#measuring-time). Expect 66 hours elapsed, 3 shop hours, 64 hours on hold, and 30 minutes overdue against the illustrative limit. Verify the counted time is 2 hours and the overdue value at the exact limit is zero. Check that the queue wait counts before work starts, managers can still see the full hold, and an imported visit with a missing entry time never reports an invented duration. [FR-08](foundational-requirements.md#fr-08)

Let the stage cross its threshold and run the overdue check twice. Expect one logical management alert for that crossing, delivered in-app and by eligible staff text according to preferences. A later visit to the same department has its own clock.

### AT-09

**Phase 2 returning customer.** On a phone in each language, request an SMS code and an email code using an account’s verified identifiers. Confirm both sign in to the same account, sign-out revokes that device, and an intake-only address sees the same prompt without getting a code. With no grant, even a matching intake phone reveals no repair. Changing a verified binding invalidates previous sessions and codes.

**Verified repair-specific access.** Redeem an eligible invitation and verify the account sees A. Sign in to the same account by verified phone, then by verified email. Both sessions see precisely the same grants. An unverified address entered at intake, a matched VIN, or an email sign-in with somebody else's forwarded invitation grants no access. Test expired, revoked, and reused invitations, shared or reassigned phone/email identifiers, and a signed-in account without a grant. Verify the desk-verified claim path for a customer unable to receive SMS. [FR-09](foundational-requirements.md#fr-09)

### AT-10

**Published milestones.** Configure one public milestone and one internal-only transition on the illustrative route. Verify the authorized tracker shows its configured completed, current, and upcoming milestones. Complete internal work and record a private hold or failed release reason. The internal history changes without publishing a private label, reason, or automatic customer text. Trigger the mapped event twice through a replay and verify one published milestone and one eligible logical text. [FR-10](foundational-requirements.md#fr-10)

### AT-11

**Customer texts, staff alerts, and callbacks.** Check permitted invitations, public milestones, approved-ready texts, and configured department and manager alerts. Simulate duplicate inbound callbacks. Verify one actionable callback item for an ordinary reply, an unambiguous repair association where supported, and staff confirmation before association for a shared number. Staff record follow-up by phone. Send an opt-out with another notification pending. Verify suppression applies before the next customer progress send and staff can continue repair work. The MVP trial can be completed without composing a two-way SMS conversation in the app. [FR-11](foundational-requirements.md#fr-11) · [Access and messaging](access-and-messaging.md)

1. Queue a vehicle for a department with two eligible employees, one opted-out member and a former member. Expect an individual assignment text for each of the first two, zero texts for the others, and the vehicle in the department queue. Follow a staff link while signed out and verify sign-in and current authorization before opening the order.
2. Start and hand off a test order by keyword in English, then repeat in Spanish. Verify the confirmation names the vehicle and destination, the individual actor appears in history and the next team receives its alert. Try a held visit, Office approvals without confirmation and the last stage. The hold and Office check require the app. The last stage enters release review and produces no ready notice.
3. Put two vehicles in the same employee’s text thread. Send a bare keyword, an uncaptioned picture, an expired reference and a confirmation after removal from the department. Expect no automatic transition or gallery association. Explicitly identify the outstanding photo and its still-authorized visit to attach it once. Customer messages, shared numbers, subscription keywords and delivery callbacks carry no staff authority.

### AT-12

**Management visibility and audit.** From a manager account, find cars awaiting workflow, active department work, recorded actors, holds, overdue work, release failures, and vehicles ready for pickup. Compare counts to the test orders. Perform a reasoned override and follow both the previous and revised path. Verify audit entries identify the actor, time, change, and reason for overrides, and preserve the original photo, review, and visit records. [FR-12](foundational-requirements.md#fr-12)

In the proposed status configuration, map the shop label *Waiting for parts* to a stage hold. Verify the underlying state, queue owner, timer, and public tracker each follow their own rules. Renaming a label cannot authorize release.

### AT-13

**Server-enforced privacy.** As another customer, request A's repair details and attachment access directly. As ordinary production staff, request its restricted jacket and front-desk callback item. Verify protected content and previews stay inaccessible. Authorized staff can access permitted production records on mobile. Verify invalid inbound-provider signatures cannot create callback work, consent records, or notifications. Disable an employee account and verify that a session opened earlier can no longer authorize actions. [FR-13](foundational-requirements.md#fr-13)

In a disposable database, give two synthetic shops the same visible RO number and department names. Check that a Paint employee can hand off their own vehicle and that the other repair retains its version, visit, history and recipients. With an otherwise valid trial code, verify production, missing and unrecognized environment settings reject issuance and redemption without creating a session.

### AT-14

Before deploying a schema change, take a populated copy of the preceding release. Compare each repair’s lifecycle, version, ordered visits, departments and complete handoff receipts after migration. Exercise a subsequent handoff and background publication with separate runtime logins. Verify both lack schema creation and audit deletion privileges. [Populated upgrade test](../../tests/migrations/intake-upgrade.ts)

**Recovery, deployment, and background jobs.** Simulate a worker restart after a committed handoff and a provider timeout with an uncertain send outcome. Recover the queued work, verify the order did not advance again, and verify ambiguous sends are reconciled before retry. Repeat a delivery callback and confirm the notification history remains consistent. In an isolated environment, restore a database backup and associated private media, verify a known order, attachment, permission, audit event, and queue entry, and measure the recovery point and recovery time. Rehearse the deployment rollback or forward recovery procedure and verify restored queues cannot resend historical texts during the drill. Record evidence against approved recovery targets or identify the targets still pending approval. [FR-14](foundational-requirements.md#fr-14) · [Production operations](production-operations.md)

### AT-15

**Visual continuity and independent hosting.** Open the staff and customer layouts with the marketing host unavailable. Verify the local vertical mark, Barlow Condensed headings, Manrope controls, DM Mono metadata, Midnight canvas, Carbon panels with 4px corners, Warm Bone text, and Racing Red primary actions. In the walkthrough choose Pickup recorded, reload, then use Back and Forward. The selector, event count, staff state and published customer view must agree at every step. Follow keyboard focus and use each contact form at 320px, tablet and desktop widths, 200% zoom, reduced motion, and forced colors. Check written status labels and the tracker’s current-step announcement. Verify the forms work with phone only for intake/enrollment and with exactly one selected identifier for sign-in. Compare against the [visual reference](../design/style-guide.html). [FR-15](foundational-requirements.md#fr-15)

On a phone, open the active department queue and hand off an in-progress car. The first tap names the vehicle and next destination. Cancel and verify the car stays put. Confirm and verify the queue updates, the acknowledgement identifies the RO and destination, and focus returns to the queue. Start a queued car in one tap. Check the same actions in Spanish, a read-only department and a held visit. Checklists, history and photos must remain reachable from the vehicle.

### AT-16

For Phase 2, open each tracker language on a device whose saved staff language is the other language. Verify the document declares the tracker language and returning to staff sign-in restores the staff language. On the staff and customer code screens, the rejected field identifies its localized error. In enrollment and intake, correct an omitted department and an invalid VIN by keyboard, then follow focus to the receipt. [Mobile checks and physical-phone trial](build-plan.md#phase-2-mobile-accessibility)

**English and Spanish.** Set an employee's language to Spanish and work a department queue, place a hold and complete a stage. Verify every label, status, error and notice appears in Spanish and that the layout holds at 320px with the longer text. Check in a customer with Spanish as the preferred language and record consent using the Spanish script. Verify the consent record stores the script's language and version. The invitation, milestone text and ready notice arrive in Spanish, and the tracker opens in Spanish. Switch the tracker to English and verify the change affects only language, not access or consent. Check in a customer with no preferred language and verify English texts. Verify a Spanish template that is not yet approved cannot be sent. Send a Spanish-language stop request and verify suppression. Verify staff-entered notes appear as written. [FR-16](foundational-requirements.md#fr-16)
