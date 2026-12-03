# Shop procedures

Use this guide to train the front desk, production workers, release reviewers, and managers. It specifies the intended mobile workflow on staff members' own phones, in English or Spanish. Action names in bold are illustrative screen labels. The operating rules come from the [foundational requirements](foundational-requirements.md).

## Check in a vehicle

1. Sign in on your own phone to your manager-authorized account with your verified phone or verified email. You stay signed in until you sign out or a manager signs you out. Choose English or Spanish for your screens.
2. Open **New check-in**. Enter the VIN, customer's name, and required phone number. Record an email if the customer supplies one. Leave it blank otherwise. Ask whether the customer prefers English or Spanish and record the answer if given.
3. If the VIN matches an open order, inspect the match. Continue on that order if it is the same job. Ask a manager to review a genuinely separate job and record the reason for an exception. A new visit after a job closes gets its own repair order.
4. Open **Permission to text**, choose the language to read aloud and read the displayed script for this phone and repair. Select the customer’s answer and enter the name of the person who answered. If nobody answered, leave **Not asked** selected. The receipt records your employee ID, the time, the exact wording and the script version. Only an explicit yes permits an invitation.
5. Save. The order appears under **Awaiting Workflow** (`AWAITING_WORKFLOW`) with its own empty workflow snapshot and no department assignment. An eligible customer gets an invitation at check-in. If a text fails, the order remains saved. Check the delivery status before reissuing an invitation.

At the desk, document vehicle condition and intake photos, mileage, keys and authorization in the existing jacket process. Choose **Insurance**, **Dealership** or **Out-of-pocket** when known. For insurance, gather the insurer, claim number, adjuster and existing estimate. A jacket upload, workflow, estimate, job type and claim reference can follow software check-in. Continue estimating and handling supplements in the existing system. [Approval and payment by job type](shop-departments-and-staff.md#approval-and-payment-by-job-type)

## Give the vehicle a repair path

1. Open the waiting order. Choose a published workflow preset and preview its departments in order. If the appropriate path is missing, ask a manager or designated preset publisher to create it.
2. Attach the preset. The order moves to **In Production** (`IN_PRODUCTION`), the first department receives the vehicle in its shared queue, and later stages remain upcoming.
3. To change a path already attached to a vehicle, ask a manager to change that specific order. Editing the reusable preset affects future attachments. The order keeps its own workflow version and history.

### Save or revise a reusable preset

Use the [shop process and team roster](shop-departments-and-staff.md) to select the applicable visits. R&I Disassembly and R&I Reassembly are separate handoffs even when the same employee performs both. Mechanical can move earlier. Place alignment after related structural and suspension work.

With preset publishing permission, open the preset catalog, give the route a recognizable name, select its departments in order, and check the first destination. Publish it so intake staff can select it. For an edit, open the saved version, change the sequence, and publish the next version. Existing orders keep the version attached to their visit.

**Illustrative example.** A publisher saves *Bodywork → Paint* for a common job. Intake can give a paint-only job a shorter preset. Both routes end in a separate release review.

## Work a department queue

1. Open your department's queue and select the repair order. Check the vehicle and visit before acting. Production staff can read ordinary repair history and gallery photos across jobs.
2. Start the queued stage when work begins. Any authorized worker in the active department can act on it. Use your own account for each update so the order records who did the work.
3. If work is blocked, choose **Hold** and record the reason, such as a missing part. Resume when the blocker clears. A queued stage returns to its queue and an in-progress stage returns to work. Internal blockers are visible to staff. An authorized publisher can separately issue an appropriate customer update.
4. Complete the active stage after the work is finished. The next department receives the vehicle automatically. If another worker already completed it, refresh the order and check the current stage. A repeated completion must advance the vehicle only once.

In **Office / Approvals and Parts**, confirm payer-specific approval and the arrival and condition of needed parts. Place the visit on hold while blocked. In **Quality Control**, compare the work with the order, inspect the finish and functions, verify scans, calibrations and alignment, and road-test as appropriate. Document a finding and have a manager route corrections to the responsible department for a fresh QC visit. Whether QC can send the car back without a manager is pending under [OP-14](open-questions.md).

When a car enters your department, the assignment text shows the vehicle, RO and a staff link. Open it to sign in, or reply with the work keyword and visit reference shown in the text. When you finish, reply with the handoff keyword. Check the vehicle and destination in the reply before sending the confirmation. If the car has moved or needs an Office check, use the current queue. [English and Spanish examples](access-and-messaging.md#department-texts-and-photo-replies)

## Add a repair photo or jacket photo

- **Repair photo.** Open the gallery on the specific repair order. While your department owns the active stage, take or select a photo and confirm the upload. The record identifies the order, employee, department, stage, and upload time. Ordinary repair photos are internal until an authorized publisher explicitly approves one for the customer.
- **Text a repair photo.** Use the same staff text conversation. Attach the picture and caption it with the photo keyword and visit reference. If you send the picture alone, answer the prompt to identify its repair. Wait for the confirmation naming the RO. The gallery receives a compressed, staff-only copy.
- **Jacket photo.** A worker with document access can choose **Add jacket photo** from the same gallery at check-in or later. Photograph the existing physical paperwork with the app's camera rather than choosing a picture from your phone's photo library, so the paperwork is not kept on your personal phone. The app applies restricted jacket access and records the stage or intake context automatically. Jacket photos stay private, and intake can proceed without an upload.
- **Photos only.** The gallery accepts photos, not videos. There is no limit on how many photos an order can have.
- **Return visit.** Use the gallery for the current repair order. Earlier visits under the same VIN retain their own images, notes, review records, and customer access.

## Review for release and record pickup

1. After the last production stage completes, the order enters **Awaiting Final Release** (`AWAITING_FINAL_RELEASE`). This applies to every vehicle, including a vehicle that passed through an optional QC department.
2. A worker with release authority performs the shop's physical final inspection and records the outcome on the order. Someone who worked on the vehicle can perform the review if they also hold release authority. Stage completion and final review are separate actions.
3. If you find a small issue you can fix yourself, fix it, then choose **Pass with minor correction** and describe what you fixed. The car becomes ready for pickup without going back to a department. The customer does not see the correction.
4. For an issue that needs department work, record a failed review with the reason and alert management. The order stays in review until management routes it for rework. Once that work finishes, perform a fresh release review. Keep earlier review outcomes in the history.
5. A passing review marks the order **Ready for Pickup** (`READY_FOR_PICKUP`). The system publishes readiness and queues the eligible customer notice. At physical handover, the front desk verifies the authorized pickup under shop procedure, records the handover, and marks the order **Delivered** (`DELIVERED`).

If management withdraws readiness for rework before handover, the front desk receives a follow-up task. Check whether the customer was already told to collect the car and contact them with the corrected status. A new passing review is required before pickup.

For **Office / Billing and Delivery**, finish the invoice and repair paperwork. Confirm insurer payment and deductible, dealer billing arrangements, or customer payment as applicable. After a passing release review, arrange collection with the authorized contact, explain repairs and applicable care and warranty terms, and obtain delivery sign-off. Record the handover once.

## Handle a customer call or text reply

Open the front desk's monitored callback queue. Review ordinary incoming texts, confirm which repair is involved, and follow up by phone. When several repairs or people share a number, keep the message unassigned until the front desk confirms the correct repair and identity. Record the disposition so the next shift can see which callbacks remain open. Opt-outs suppress further applicable texts immediately. Expanded threaded conversations and in-app reply composition belong to a later release. See [customer access and messaging](access-and-messaging.md).

For a customer who cannot use SMS, verify their identity at the desk and issue an in-person claim code for this repair. The customer redeems it using a verified email. Escalate disputed vehicle links and changed or shared phone numbers for verification before granting access.

## Run the management board

For **worker enrollment**, a manager authorizes the person to join the shop. Collect their required phone and optional email, then assign their departments and capabilities. They can use either identifier after verifying it for that account. A phone-only worker can begin without supplying email. A worker who later adds an email verifies it before using it for sign-in.

When an employee leaves or loses their phone, disable the account or choose **Sign out of all devices** that same day. Staff sessions never expire on their own, so this is the only way to end access on a personal phone.

- During setup, enroll named employees and assign department memberships and capabilities. Configure departments, presets, internal status labels, customer-facing milestones, staff alerts, shop hours, and department time limits. Select authorized release reviewers and document staff.
- Review waiting orders, shared queues, work in progress, holds, overdue stages, failed release reviews, and vehicles awaiting pickup. Assignment alerts reach the incoming department. Overdue work and failed reviews appear for management with eligible SMS alerts.
- Read total elapsed time, configured shop hours, hold duration, and overdue time as separate measures. A documented hold pauses the business-hours overdue clock. The full wait remains visible. See [workflow and time calculations](workflow-and-release.md).
- To reroute or return a vehicle, record the reason and intended department. The order retains prior visits, decisions, timestamps, and the employee who authorized the change.
- At launch, manually enter cars already at the shop at their actual known stage. Record the current observation and its source. Leave earlier times unknown, avoid replaying old handoffs or milestone texts, and explicitly choose whether to invite each eligible customer. A car that has finished production enters final release review so an authorized reviewer can record its readiness.

## Before the shop trial

Management supplies the approved verbal script, release-authority roster, notification settings, callback coverage, and actual shop calendar. Run a representative repair from check-in to pickup on staff members' own phones, including failed release, rework, a pass with minor correction, a Spanish-speaking customer, a shared-number reply, and a declined text invitation. Use the [acceptance criteria](acceptance-criteria.md) and [open questions](open-questions.md) for sign-off.

[Project README](../../README.md)
