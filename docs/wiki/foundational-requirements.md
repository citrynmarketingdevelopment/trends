# Foundational requirements

**Confirmed requirements · Primary development reference.** These rules govern the first release of the Trends Collision Repair Management Platform. An employee action, database design, public milestone, or message template that conflicts with a rule requires a documented revision to this specification. Each ID below links to its acceptance scenario.

The unit of work is a **repair order**, meaning one shop visit. A **department stage** is one occurrence of a department on that order’s route. A **customer milestone** is a separately published event on the customer’s timeline. A **release review** is an authorized decision about readiness for pickup.

## Check-in and production

Management supplied the [Bakersfield department catalog, roster and shop process](shop-departments-and-staff.md). Use the 12 departments as the initial shop catalog. The 14 activities describe how work may move through the shop. Each repair still receives the route its work requires.

<a id="fr-01"></a>
### FR-01 · Three-field check-in

The three required intake fields are VIN, customer name, and phone number. **Email is optional** and can be added later. An email alone cannot satisfy the phone requirement. Saving creates an order in **Awaiting Workflow**. Workflow assignment, SMS permission, a jacket photo, and outside claim or order references can all follow. Record the named respondent, the signed-in employee who collected the answer, the time, the recipient phone and the exact English or Spanish script and version on the repair. Only an explicit yes for that repair can queue one tracker invitation. An active phone suppression blocks dispatch, including after enqueue. A matching open VIN requires manager review before creating an additional open order. A later visit has a new order ID. [Staff procedure](shop-procedures.md) · [AT-01](acceptance-criteria.md#at-01)

Office identifies insurance, dealership or out-of-pocket work as information becomes available. Keep the job type optional at software check-in. Follow the physical jacket process for condition, intake photos, keys, mileage, authorization and claim details. Dealership approval and billing contacts do not establish customer tracker grants.

<a id="fr-02"></a>
### FR-02 · Presets and independent order routes

Managers configure the department catalog at setup and may grant workers permission to create, name, edit, publish, and reuse ordered presets. Each repair order owns an independently versioned route, initially unrouted. Attaching a preset captures its department sequence and source version. Later preset edits apply to future attachments. An authorized manager can revise an active order’s route with a reason. Preserve the previous route and stage history, including repeat visits to a department. [Workflow rules](workflow-and-release.md) · [AT-02](acceptance-criteria.md#at-02)

Publishing a preset and assigning a published version are separate permissions. An authorized intake worker or route manager can preview and assign a waiting repair. Assignment places only the first occurrence in the queue and records the employee and the exact published version. If the preset changes after preview, the employee must review it again before assigning it.

<a id="fr-03"></a>
### FR-03 · Order lifecycle and stage ownership

Track order lifecycle separately from stage status. An unrouted order has no active department. Attaching a route queues its first stage. During production, exactly one stage owns the car. Completing it queues the next configured occurrence, or moves the order to final release review when the route is exhausted. A documented hold keeps the stage with its department and blocks completion until resumed. [State tables](workflow-and-release.md) · [AT-03](acceptance-criteria.md#at-03)

The agreed lifecycle distinguishes waiting for a route, production, release review, pickup readiness, and delivery. **Awaiting Workflow** is the required initial status. The workflow guide supplies the proposed names for the other statuses. A past interrupted visit keeps its recorded state and exit reason in the revision history.

<a id="fr-04"></a>
### FR-04 · Individual accounts and shared work queues

Worker signup requires a phone number and accepts an optional email. Management authorizes enrollment and assigns departments and capabilities. The approved phone number is the employee’s username. At first login the employee verifies that number by text and sets a password. Each new session uses the phone number and password. Staff who forget the password can verify their enrolled phone by text and choose a replacement. A completed reset ends all earlier sessions. If an employee loses access to their phone, a same-shop enrollment manager verifies their identity in person and approves a replacement number. Approval signs out the lost device. The employee proves ownership of the replacement by SMS and sets a new password to regain the same account and permissions. Any authorized member of the active department may update its stage. Once the car transfers, the previous department loses stage-write access. Managers can intervene using their separate authorized, audited override. Enforce these rules on the server. [Access rules](access-and-messaging.md) · [AT-04](acceptance-criteria.md#at-04)

Use one employee identity across their rostered departments. R&I Disassembly and R&I Reassembly have separate queues. Office owns check-in, approvals and parts, and billing and delivery. Privileged grants, including final release authority for a QC team member, require explicit management authorization.

Staff use their own personal phones. A staff session stays signed in with no expiration until the employee signs out, a manager disables the account or signs the employee out of all devices, or a sign-in identifier is reassigned. Each of those actions takes effect on the employee's next request. A car is owned by one department at a time. The shop does not run parallel department stages.

<a id="fr-05"></a>
### FR-05 · One completion, one handoff

A completion applies to the stage occurrence the worker saw. Concurrent taps by two workers, a timeout followed by a retry, or a late request from a previous visit to the same department must produce at most one transition, one handoff history entry, and one logical set of notifications. A stale client can refresh to see which action succeeded. [API contracts](data-and-api.md) · [AT-05](acceptance-criteria.md#at-05)

<a id="fr-06"></a>
### FR-06 · Final release before readiness

Every vehicle requires an authorized final release review using the shop’s existing physical inspection process. A route may include a QC department. Finishing any department, including QC, leaves the final release decision outstanding. A worker with release permission may finish the last stage and record the review as two distinct actions. A reviewer may fix a small issue during the review and then record a pass without sending the car back to a department. That pass identifies the minor correction internally. A failure that needs department work records the reason for management, followed by rework and a fresh review. A pass, with or without a minor correction, permits the ready milestone and eligible pickup notification. Front desk records physical pickup separately. [Release rules](workflow-and-release.md) · [AT-06](acceptance-criteria.md#at-06)

## Records and measurement

<a id="fr-07"></a>
### FR-07 · Visit-specific history and photographs

Store customer association, route history, notes, gallery, optional jacket images, and audit events against the repair order. Record uploader, department or intake context, stage occurrence when applicable, and time. Staff can photograph the physical check-in paperwork into the same gallery during intake or later. Existing paper procedures still apply. Production staff can read ordinary repair histories and galleries across jobs. Restrict jacket images to authorized document staff and permit customers to see only specifically published repair photos. Attachments are photographs only. Video is not accepted. The product sets no limit on the number of photos for an order. [Gallery procedure](shop-procedures.md) · [AT-07](acceptance-criteria.md#at-07)

An authorized employee can text an ordinary repair photo for the vehicle in their department. Compress it before adding it once to that visit’s private gallery. Preserve the employee, department, stage and receipt time. The app’s restricted camera flow handles jacket paperwork. [Staff photo replies](access-and-messaging.md#department-texts-and-photo-replies)

<a id="fr-08"></a>
### FR-08 · Independent clocks and red flags

Record department entry, exit, and hold intervals. Expose wall-clock elapsed time, elapsed configured shop hours, hold duration, and overdue time separately. A stage’s threshold clock starts at queue entry and excludes closed hours and the portion of a hold inside shop hours. Management can see the full wait even when the threshold clock pauses. Mark unknown times for cars already in the shop. [Timing definitions and worked example](workflow-and-release.md) · [AT-08](acceptance-criteria.md#at-08)

## Customer access and messaging

<a id="fr-09"></a>
### FR-09 · Verified access to a particular repair

Customers can sign in with their verified phone or verified email. Either method authenticates the same account. A returning customer receives a one-time code only at a previously verified login identifier. A changed binding invalidates earlier customer sessions and outstanding codes. Invite an eligible customer, verify the claim for that repair, and grant access explicitly. An account can hold grants for multiple visits, including approved completed history. Collecting a phone or optional email at intake grants no access, and a contact match cannot merge accounts. Preserve the desk-verified, single-use claim and verified-email path when SMS is unavailable. [Customer access](access-and-messaging.md) · [AT-09](acceptance-criteria.md#at-09)

<a id="fr-10"></a>
### FR-10 · Customer-facing progress

Define public milestones and labels independently of the shop’s department names and stage transitions. Customers can see check-in, current public progress, upcoming applicable milestones, approved updates, and published photos on their own orders. Internal notes, hold reasons, jacket documents, management alerts, and employee activity stay private. Only a passed release review authorizes a ready-for-pickup milestone. The tracker does not show an estimated completion date. [Publication rules](access-and-messaging.md) · [AT-10](acceptance-criteria.md#at-10)

<a id="fr-11"></a>
### FR-11 · Automated texts and accountable reply handling

Trends operates the Signal House sender for staff verification codes and consented tracker invitations. Trends issues and verifies the expiring staff code. An invitation receipt records provider acceptance. A provider refusal or uncertain submission must remain distinguishable from an accepted invite. When a vehicle enters a department queue, notify each eligible member. The staff text identifies the vehicle and offers two ways to act. The employee can sign in to the queue or reply with keywords to start work and hand it to the next destination. Both paths enforce current membership, the same stage and release rules, individual attribution and one handoff per occurrence. An employee can reply with a repair photo under FR-07. Honor staff opt-in, preferences and opt-outs. Management exceptions also have in-app and eligible SMS alerts. [Department texts and photo replies](access-and-messaging.md#department-texts-and-photo-replies) · [AT-05](acceptance-criteria.md#at-05)

Staff record verbal opt-in for customer repair texts. Ordinary customer replies go to a monitored front-desk callback queue for matching and phone follow-up. The threaded customer-service inbox remains a later phase. [Messaging procedures](access-and-messaging.md) · [AT-11](acceptance-criteria.md#at-11)

## Management and operations

<a id="fr-12"></a>
### FR-12 · Management visibility, configuration, and audit

Give management a view of unrouted cars, active queues, department ownership and workloads, holds, overdue stages, release failures, and readiness. Authorized managers configure departments, presets, permissions, status labels, notification rules, shop hours, and thresholds. Configuration must preserve the lifecycle and release gates defined here. Record who or what acted, what changed, when, and the reason for an override. The shop-floor procedures must work on phones and tablets. [Shop procedures](shop-procedures.md) · [AT-12](acceptance-criteria.md#at-12)

<a id="fr-13"></a>
### FR-13 · Private access to data and files

Check staff authority, repair-specific customer grants, and file visibility on every relevant server request. Private file storage and downloads must protect originals and previews, including jacket photos inside the shared gallery. Restrict access to contact details, conversations, and audit records by task. Revocation must stop future access. Keep credentials and customer information out of public responses and operational logs. [Security and access](access-and-messaging.md) · [AT-13](acceptance-criteria.md#at-13)

<a id="fr-14"></a>
### FR-14 · Reliable delivery, deployment, and recovery

A failed notification must leave committed shop work intact. Persist delivery intent, deduplicate events and retries, surface failures, and handle uncertain provider outcomes before resending. Require controlled deployments, recoverable migrations, protected backups for records and files, monitoring, and a demonstrated restore. Recovery must reconcile pending communications without replaying stale invitations or pickup notices. [Production operations](production-operations.md) · [AT-14](acceptance-criteria.md#at-14)

<a id="fr-15"></a>
### FR-15 · One Trends visual identity across hosts

The approved `trends-frontend` marketing project is the design source for both private workspaces. Serve this project's copy of the Trends mark, typefaces, tokens, and shared CSS from its own deployment. Use the finished website’s dark palette, uppercase display headings and shared action styles for forms, shop screens and customer tracking. The private application runs at `app.trendsautocollision.com`. Keep its session and repair authorization scoped to that host. [Brand and style guide](brand-and-style.md) · [Component rules](ui-components.md) · [AT-15](acceptance-criteria.md#at-15)

Staff and customer forms must work by touch and keyboard in both languages. Validation identifies the field to correct, and saving intake gives the user a reachable confirmation. The tracker document uses the language selected for the customer even on a shared staff device. [Mobile acceptance](acceptance-criteria.md#at-16)

<a id="fr-16"></a>
### FR-16 · English and Spanish

The staff workspace and the customer tracker are available in English and Spanish. Each employee chooses a language for their own account. Intake can record a customer's preferred language as an optional field, and the customer can change it in the tracker. The three required check-in fields stay the same. Invitations, milestone and pickup texts, milestone labels, approved updates, the verbal consent script, and opt-out and help wording exist in both languages. Customer texts use the customer's preferred language and default to English when none is recorded. Consent evidence records which language's script was read. Spanish text is drafted with AI assistance and requires Trends approval before any customer or employee sees it in production. Staff-entered notes and hold reasons are shown as written and are not translated. A language preference grants no access and no messaging permission. [Messaging procedures](access-and-messaging.md) · [AT-16](acceptance-criteria.md#at-16)

The [architecture decision log](architecture-decisions.md) distinguishes proposed mechanisms from these obligations. The [approval register](open-questions.md) tracks values and policies the shop still needs to supply.
