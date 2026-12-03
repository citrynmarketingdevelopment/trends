# Data model and API contracts

The foundation governs this reference. The first working flow uses Next.js, Prisma and PostgreSQL in isolated local staging. The production design puts the application on a DigitalOcean Droplet at `app.trendsautocollision.com`. **Confirmed requirements** define observable behavior. **Proposed implementation** covers record names, constraints, endpoint paths and wire formats. The build plan identifies which contracts currently run. [Foundation](foundational-requirements.md) · [Architecture decisions](architecture-decisions.md) · [Build plan](build-plan.md) · [Acceptance criteria](acceptance-criteria.md)

## Confirmed lifecycle rules

| Repair order lifecycle | Active internal stage | What the application may do next |
|---|---|---|
| `AWAITING_WORKFLOW` | None | Attach the first route. A consented customer can already claim this repair and see check-in. |
| `IN_PRODUCTION` | Exactly one visit in `QUEUED`, `IN_PROGRESS`, or `ON_HOLD` | The owning department may act on this visit. Later visits remain `UPCOMING`. |
| `AWAITING_FINAL_RELEASE` | None | An authorized reviewer records the final inspection result. A pass, including a pass with a minor correction, marks the order ready. A failed review keeps readiness blocked and sends the repair to management for rework. |
| `READY_FOR_PICKUP` | None | Front office records delivery, or management explicitly withdraws readiness to correct the repair before pickup. |
| `DELIVERED` | None | Preserve the completed visit. A later vehicle check-in creates a new repair order. |

A department starts a queued visit, then completes an in-progress visit. A documented hold may begin while queued or in progress. Resume restores the recorded pre-hold state. Completion sets the visit to `COMPLETED` and queues the next visit, or moves the order into final release review. A QC department can appear in a preset. Completing that department has the same handoff behavior as completing any other. The final review is a separate, authorized action on the order. See [workflow and release](workflow-and-release.md).

The state table implements [FR-03](foundational-requirements.md#fr-03). Stage writes and release use the independent authority defined by [FR-04](foundational-requirements.md#fr-04) and [FR-06](foundational-requirements.md#fr-06).

## Proposed relational model

| Records | Keys, ownership and constraints |
|---|---|
| Shop, employee, department, membership, capability | Use stable IDs scoped to the shop. Store employee identity separately from department membership. Capabilities cover intake, publishing presets, managing routes, final release, documents, customer publication and management. Store each employee's interface language (`en` or `es`). Preserve actor references when employment or membership ends. |
| Customer, account, vehicle, repair order | A VIN identifies a vehicle. A repair-order ID identifies one visit and owns its records. Store the intake name, required phone, nullable email, job type and nullable preferred language (`en` or `es`), and a separate reference to any verified account. An unclassified or phone-only record remains valid. A shared or changed contact cannot merge identities or confer access. Serialize open-order checks for a shop and normalized VIN, including simultaneous intakes. A second open order needs a recorded manager exception. |
| Preset, published preset version | A published version contains an ordered department sequence. Edits publish a new version. Archiving keeps older versions available for provenance. |
| Order route revision, route entries, stage visit | Intake creates an independent empty route revision. Attaching a preset copies it into a new numbered revision owned by the order. Entries reference stable visit IDs and contain the routing configuration needed to execute that revision. A reroute creates another revision, preserves completed visits and adds a new visit ID for a return to the same department. Store prior revision and optional source preset version. |
| Stage event, hold interval, final review, delivery | Record queue entry, work start, holds, resumes, exit and reason, with the server time and individual actor. Closing a superseded visit during a reroute records why it ended and preserves its actual last state. A review references the order and route revision reviewed, the reviewer, time, and outcome: `PASSED`, `PASSED_WITH_MINOR_CORRECTION` or `FAILED`. A minor correction stores the reviewer's internal note when one is supplied (required or optional per OP-15). Delivery records the confirming employee and actual pickup time. |
| Attachment, publication, public milestone | Every attachment is a photograph and belongs to an order. Reject video and other file types. Apply no per-order count limit. Record uploader, department or intake context, optional stage visit, time, category and private storage key. Customer publication references a specific repair photo. Jacket photos stay restricted. Store named customer milestones, their display order, approved English and Spanish labels and publication events independently from stage history. Multiple handoffs may map to one milestone or none. |
| Invitation, repair access grant, consent | Bind a single-use invitation to the order and intended recipient. Track its expiry, redemption or revocation and store a token digest. A grant binds an authenticated customer account to that specific order. Record verbal SMS consent evidence independently from account verification, including choice, recipient, purpose, date, employee, script version and script language. Keep sender/number-level suppression so a queued text for another order also respects an opt-out. |
| Account sign-in identifier | Bind each verified phone or email to the stable account ID, its channel, normalized value, and verification time. Store an optional intake or enrollment email as unverified contact data until ownership and account binding are established. A credential that ambiguously identifies multiple people cannot sign anyone in. |
| Session, message template | Store each session server-side with its account, sign-in channel, creation and last-use time, and revocation time. Staff sessions have no expiration ([AD-20](architecture-decisions.md)). Every request checks that the session is not revoked. Store each message template per language with its own version and approval status. Send only approved versions. |
| Command receipt, audit event, outgoing event, delivery, inbound event, callback task | A receipt identifies one actor's command. Audit records who changed what and when, including reasons for overrides. Outgoing events and per-recipient deliveries have stable identifiers. Inbound messages are unique by provider account and message ID. Each ordinary inbound reply creates at most one front desk callback task. |

Enforce shop and order ownership through foreign keys, including across stage, photo, review, grant and published milestone references. Maintain one current route revision. The staging implementation identifies the active visit through its state and enforces uniqueness with a partial PostgreSQL index on order ID. A superseded visit cannot become the target of a new stage command. A later rework visit gets its own clock. Store event instants in UTC and use the shop's configured local calendar to compute working time.

Model one repair against [FR-01](foundational-requirements.md#fr-01), one order-owned route against [FR-02](foundational-requirements.md#fr-02), and its evidence against [FR-07](foundational-requirements.md#fr-07).

## Proposed HTTP interface

**Bakersfield configuration.** Seed departments and provision individual, manager-authorized memberships from the [dated roster](shop-departments-and-staff.md#department-roster). The two R&I columns represent distinct department IDs. Keep one Office ID across its activities. Retain the activity label and ordered occurrences in each order-owned revision. A roster name is a display label, never a login key or a privileged grant.

The table describes business operations and proposed HTTP interfaces under `/api`. Staff forms submit to Next.js Server Actions, which resolve the session and call shared commands. Provider callbacks use route handlers. Server code assigns actors, times, queue destinations and public fields. Retryable writes carry a command key, the observed stage occurrence and order version. [AD-21](architecture-decisions.md#build-decisions-locked-on-2026-12-02)

| Method and route | Inputs and result | Guard and side effects |
|---|---|---|
| `PATCH /repair-orders/{orderId}/job-type` | Accept `jobType` as `insurance`, `dealership`, `outOfPocket` or null, plus expected order version. The same optional field can be supplied at creation. An absent value on an older order means unclassified. | Authorized intake staff can classify an open order. Audit changes. This field provides Office approval and billing context. Updating it cannot grant access, send a message, or change the route. |
| `POST /repair-orders` | Required business inputs are `vin`, `customerName`, and `phone`. Accept optional `email`, `jobType`, `language` (`en` or `es`) and separate consent evidence. Returns `201` with the new order ID, lifecycle and version. | Intake capability. Create the order, empty route revision and audit entry together. Queue an invitation for an eligible individual with recorded permission. Dealer billing details alone cannot trigger an invitation. A duplicate open VIN produces a reviewable conflict. |
| `GET /repair-orders/{orderId}`, `GET /departments/{departmentId}/queue` | Return the caller's permitted operational view or queue. | Check shop access and field-level permissions. All production staff can read ordinary repair history and gallery across shop orders. Restrict contact details, jackets and front desk communications by capability. |
| `POST /workflow-presets`, `POST /workflow-presets/{presetId}/versions` | Publish a named, ordered sequence or a revised version. Return the published version ID. | Managers or designated publishers. All referenced departments must be available in the shop. Publication changes future selections. |
| `POST /repair-orders/{orderId}/route` | Supply `presetVersionId` and expected order version. Return the new route revision, version and active visit. | Routing capability on an order awaiting workflow. Copy the selected version, queue the first department, audit the change and generate an assignment event. |
| `POST /repair-orders/{orderId}/stages/{visitId}/transitions` | Supply start, hold, resume or complete and expected order version. A hold requires a reason. | Require permission in the active department and an exact visit match. Complete uses the guarded transaction below. A group queue permits any authorized member to act. |
| `POST /repair-orders/{orderId}/route-revisions` | Supply the intended change, reason and expected version. Return the resulting revision and active visit. | Manager override. Validate the revision against actual history, record changed assignments and notify affected queues. Withdrawal from ready status must be explicit and prompt front desk follow-up. |
| `POST /repair-orders/{orderId}/release-reviews`, `POST /repair-orders/{orderId}/delivery` | Submit the paper inspection result (`passed`, `passedWithMinorCorrection` with its note, or `failed` with a reason) and expected version, or confirm actual pickup. | Release capability required for review. A pass or a pass with a minor correction on the current eligible revision marks ready and emits one public readiness event. The correction note is never projected to the customer. Failure records the reason and requires a management reroute and rework before another review. Front office or explicitly authorized manager records delivery only from ready. |
| `POST /repair-orders/{orderId}/attachments`, `POST /repair-orders/{orderId}/attachments/{attachmentId}/finalize` | Request a private upload for a selected category, then confirm it. Return an attachment ID and its processing state. | Verify order, category and current access on both calls. Assign the correct stage or intake context. Finalization checks that the content is an accepted image format before exposing the file. A customer release is a separate publisher action on an eligible repair photo. |
| `POST /customer/invitations/redeem`, `GET /customer/repair-orders/{orderId}` | Redeem a repair-specific invitation with verified identity. Fetch only the approved tracker view. | Redeem once in a transaction. Require a live grant on every read, including media downloads. Front desk identity verification with an in-person claim code and verified email supports customers unable to receive texts. |
| `POST /webhooks/twilio/inbound`, `POST /webhooks/twilio/status` | Persist a verified incoming message or delivery status and acknowledge after durable capture. | Check the signature, account and receiving sender. Handle subscription/help keywords first. Dispatch authorized staff commands and MMS to the handlers below. Ordinary customer replies enter callback handling. Delivery callbacks update delivery tracking only. [Twilio webhook requests](https://www.twilio.com/docs/messaging/guides/webhook-request) |
| `GET /front-desk/callbacks`, `PATCH /front-desk/callbacks/{taskId}` | List unresolved replies, confirm an ambiguous repair, or record callback completion. | Front desk capability. Link an unambiguous reply to its order. Leave shared-number or multiple-order matches unassigned until confirmed. Closing a task records the staff actor and disposition. |

### Supporting staff and customer operations

| Proposed interface | Guard and result |
|---|---|
| `GET /workflow-presets`, `GET /workflow-presets/{presetId}/versions/{versionId}` | Staff with routing or publishing access list selectable presets and preview the ordered departments of the selected version before attachment. |
| `POST /repair-orders` with a reviewed duplicate exception | A manager submits the intended intake, the existing conflicting order IDs and a reason after reviewing them. In one transaction recheck the authenticated manager's authority, shop, normalized VIN and current open-order set. If that set changed, request fresh review. Audit the exception against this one new order and its specific conflicts. It cannot authorize another intake. |
| `POST /repair-orders/active-at-launch` | Authorized staff enter an existing shop job at its verified stage and record an explicit invitation choice, subject to current consent. Create the order-owned route, record the observed starting position, retain unknown earlier times, and suppress artificial past transitions or texts. Cars awaiting a route can stay unrouted. A car with production already finished enters final release review. Initialization cannot mark a car ready or delivered or bypass the authorized review. |
| `POST /repair-orders/{orderId}/notes`, `PATCH /repair-orders/{orderId}/references`, `POST /repair-orders/{orderId}/publications` | Store internal note authorship on the order. Authorized intake or office staff can add an external repair-order or claim reference after check-in. A designated publisher can separately publish an approved update or an eligible repair photo from this order. The release service reserves the pickup-ready publication for a passed current review. |
| `GET /repair-orders/{orderId}/attachments/{attachmentId}/content`, `GET /customer/repair-orders/{orderId}/attachments/{attachmentId}/content` | Authorize staff by category and order. Authorize customers by active grant and current published photo ID. Apply the same guard to preview and original. |
| `POST /repair-orders/{orderId}/consents`, `POST /repair-orders/{orderId}/invitations` | After check-in, authorized staff can log the customer's verbal choice and evidence. Queue the initial invitation once when first eligible. For an explicit reissue, respect current suppression and recovery status, invalidate the replaced invitation, and audit issuance. |
| `GET /customer/repair-orders`, `POST /repair-orders/{orderId}/grant-revocations` | Return only explicitly granted repair orders to the signed-in customer. An authorized staff member can revoke a grant with a reason and stop future access to that order and its files. |
| `POST /management/employees`, `PATCH /management/employees/{employeeId}/access`, `PATCH /management/shop-settings` | Require management authority for enrollment and access changes. Worker signup requires `phone` and accepts optional `email`. Assign departments and rights separately. Disabling an account blocks its staff sessions. A manager can also sign an active employee out of all devices without disabling the account. Audit configuration changes and record their effective time. |
| `PATCH /account/preferences`, `POST /account/sessions/revocations` | A signed-in employee or customer sets their interface language, or signs out of all their own devices. Language changes take effect on the next page and do not change consent or access. |
| `GET /management/production` | Give authorized managers scoped order and queue counts, holds, four timing measures, failed reviews and readiness. Trace a displayed count back to its constituent orders. |

Launch initialization uses the same duplicate-VIN review and customer-access checks as ordinary intake. A verified current stage may be recorded with partial timing. Past stages with unknown completion history cannot emit synthetic handoffs.

For customer-facing read models, project explicitly authorized fields from published milestones, release state and published repair photos. The intake acknowledgement can appear before workflow assignment. An internal hold, reroute, department name, employee note or uploaded image alone does not publish a milestone or trigger a customer text. See [access and messaging](access-and-messaging.md).

Customer APIs implement [FR-09](foundational-requirements.md#fr-09) and [FR-10](foundational-requirements.md#fr-10). Management operations implement [FR-12](foundational-requirements.md#fr-12).

### Contact fields and sign-in

**Confirmed requirement.** Both intake and staff enrollment require a phone even when email is supplied. A missing email, a blank optional field, or an older record without email is valid. Approved staff verify the enrolled phone once to create their password. Existing staff without a password complete the same setup, including previously verified accounts. Customers may use verified phone or email codes. Account access and consent to repair texts remain separate.

**Proposed contract.** Trim contact inputs. Treat an omitted, null, or whitespace-only optional email as absent. Validate a supplied email and normalize a valid phone for the shop's dialing region. Return a field-level validation error for a missing or invalid required phone. A new contact address on an order does not overwrite a verified login.

Staff use Server Actions for SMS setup, one-time proof consumption, password creation and phone/password sign-in. A password reset requires a separate recovery challenge for the verified phone on an enabled account with an existing password. Saving consumes the proof, replaces the hash, clears failed guesses, revokes earlier sessions and creates one fresh session in one transaction. An old sign-in challenge cannot authorize password setup. Correcting a phone revokes sessions and clears the password and setup proof.

| Customer operation under `/api/auth` | Inputs | Result |
| --- | --- | --- |
| `POST /sign-in/challenges` | One `channel` (`phone` or `email`) and one `identifier`. Resolve the customer account on the server. | Return the same acknowledgement for eligible and unknown identifiers. Challenge only a previously bound, verified destination appropriate for the account. Apply expiry and attempt limits. |
| `POST /sign-in/verifications` | Opaque challenge reference and proof for that channel | Consume valid proof once and establish the corresponding account session. Both channels resolve to the same stable principal and existing privileges. Failure leaves access unchanged. |
| Add or replace a login identifier | Authenticated account or verified assisted recovery, plus proof of control of the new destination | Record verification before enabling the new login. Resolve collisions through support. A contact match grants neither a repair nor staff membership. |

The [shared field components](ui-components.md) post one active sign-in identifier. Twilio Verify handles phone challenges and Postmark delivers email codes under AD-13. A repair-specific invitation or desk claim is still required before a customer can see an additional order.

### Completing one stage exactly once

**Illustrative request** for the proposed transition endpoint. The caller has read order version 12 and the currently active visit `visit_A`.

```http
POST /api/repair-orders/order_X/stages/visit_A/transitions
Content-Type: application/json
Idempotency-Key: 251f84af-2056-4319-9ff5-bc6d203b04b1

{"action":"complete","expectedVersion":12}
```

1. Authenticate the employee. Scope a command receipt to shop, actor, command key and operation. Bind it to the request target and payload fingerprint. A duplicate with the same fingerprint returns the recorded acknowledgement after checking current access to that receipt. Reusing the key for different input yields a conflict.
2. Within one database transaction, serialize changes to the order. Coordinate concurrent claims of the receipt with a uniqueness constraint. Recheck the expected version, active visit, allowed transition and the actor's current department permission. The target visit comes from the URL. A stale request must never operate on a replacement visit.
3. Complete that visit once. Activate exactly the next visit from the order's current snapshot, or move to `AWAITING_FINAL_RELEASE`. Increment the order version. Persist stage times, audit history, configured public milestone events, durable notifications and the successful receipt in the same commit.
4. Respond with the committed order version, resulting lifecycle and next active visit ID, or null. Deliver notifications after commit. A lost HTTP response can be retried with the same key. Two workers completing the same visit with different keys produce one successful transition and one conflict after authorization.

Exercise the transaction against [FR-05](foundational-requirements.md#fr-05) and [AT-05](acceptance-criteria.md#at-05).

### Staff SMS and MMS

**Proposed implementation.** Use the existing inbound webhook, stage-transition service and private attachments. The following records connect a provider event to the employee and visit. [Conversation examples](access-and-messaging.md#department-texts-and-photo-replies)

| Input | Binding and durable result |
| --- | --- |
| Department queue entry | Create one delivery per queue-entry event, employee and channel. The SMS reply reference belongs to that employee, their verified number, the receiving sender and the immutable order/visit. Recheck the active visit and recipient at dispatch. |
| Staff keyword | Deduplicate on provider account and inbound message SID. Resolve one active employee and valid enrollment. Match the reference and check revocation, membership and stage state. A start uses the observed queue version. A handoff preview reads the current version and destination for the same active visit and saves both in a short-lived confirmation. Consume it in the app’s guarded transition transaction. Record actor, channel, inbound ID, old/new state and outcome. Acknowledge after commit. |
| Stale or ambiguous reply | Leave the repair untouched. An eligible employee can refresh through the authenticated app or answer a specific clarification. A reference carries no independent authority. Disabling an account, changing its phone or signing it out everywhere invalidates pending commands and confirmations. Re-enable texting on a verified, signed-in employee device before issuing fresh contexts after a lost-phone revocation. |
| Incoming photo | Read `NumMedia` and each indexed media item from the verified Twilio message. Persist one processing job per account, message SID and media index. Bind it to the resolved employee, order and exact stage. An unassigned image stays in restricted temporary storage until explicitly matched. [Twilio inbound media fields](https://www.twilio.com/docs/messaging/guides/webhook-request) |

The media worker retrieves provider media using authenticated server-side access. Check the byte and pixel limits and actual decoded format, then honor orientation, strip metadata including GPS, resize and re-encode a compressed gallery image and thumbnail. Test readability on shop photos before setting dimensions, formats and quality under OP-09. At finalization recheck gallery permission and visit ownership. Expose only completed private images and record employee, department, occurrence, receipt time and source `MMS`. Deduplicate the attachment with the same per-item key on retry, including a crash after storage succeeds. A failed item stays out of the gallery. Report which items saved and offer the in-app upload for a failed photo. Retire temporary/provider copies under the approved retention policy. Customer publication remains an explicit authorized action. [Private media operations](production-operations.md) · [Twilio media authentication](https://www.twilio.com/docs/usage/security#protect-media-access-with-http-basic-authentication)

**Proposed failures.** Return `401` for an absent session, `403` for an unauthorized operation on an otherwise visible resource, and `404` for an unavailable or concealed resource. Use `409` for stale versions, incompatible state, duplicate open orders, or conflicting command-key reuse. Use `422` for invalid business inputs. A worker who receives a stage conflict refreshes the order before taking another action. Customer errors must not reveal whether a VIN, unrelated order, or different person's account exists.

### Office handoffs and QC corrections

For a routed **Office / Approvals and Parts** completion, the proposed command includes an `officeClear` confirmation of required approvals and checked parts. Verify the current occurrence and record the confirming staff member and time before handoff. A missing confirmation leaves the vehicle in Office. The estimate, supplement and payment records stay in the existing system.

For a QC correction during production, the proposed route-revision command identifies the interrupted QC occurrence, responsible department, reason and expected order version. If structural or suspension rework affects alignment, include a fresh alignment occurrence after the correction and before repeat QC. Commit the new revision and first queue assignment together. Closing the old visit and hold does not mark that inspection complete or publish a readiness event.

## Clock and evidence rules

Measure a department visit from queue entry through exit or the observation instant while active. Compute **total elapsed time** from wall-clock instants, **shop hours** from overlap with the applicable shop calendar, and **hold duration** from the union of recorded hold intervals. Compute chargeable time by subtracting only the portion of holds overlapping shop hours. **Overdue time** is the positive excess of chargeable time over the applicable department threshold. Include the threshold and calendar version or effective configuration with the calculation so a later settings change can be explained. Record whole-order elapsed time separately from per-visit metrics.

Use the [Friday-to-Monday worked example](workflow-and-release.md#measuring-time) as the calculation fixture for [FR-08](foundational-requirements.md#fr-08). An imported active repair begins measured tracking from observation or a verified earlier time. Leave unknown historical durations unpopulated.

The [production operations guide](production-operations.md) covers retries, private media, backups and restoration. Hosting, identity delivery, storage and job services are [locked](architecture-decisions.md). Recovery targets and retention still need [shop approval](open-questions.md). Return to the [project README](../../README.md).
