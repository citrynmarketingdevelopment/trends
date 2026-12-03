# Specification changelog

This log records decisions about the specification. Release of the software and completion of the shop trial are tracked separately.

## 2026-12-03 · Returning customer sign-in

- Added bilingual customer sign-in with verified text or email codes, separate customer sessions and device sign-out. The local seed supplies a synthetic account with both verified identifiers. [Staging walkthrough](local-development.md#try-returning-customer-sign-in) · [Phase 2 plan](build-plan.md)

## 2026-12-03 · SMTP.com verification email

- Adopted the SMTP.com API settings and sender used by trends-frontend for verification emails. The staging simulator covers English and Spanish email submissions. [Email setup and tests](local-development.md#test-verification-email)

## 2026-12-03 · Signal House verification and invitations

- Switched staff activation, password recovery and consented tracker invites to Signal House. Trends verifies its own expiring staff codes. The worker records accepted or refused invitations and holds uncertain submissions for reconciliation. [Staging setup](local-development.md#test-staff-codes) · [Phase 2 plan](build-plan.md)

## 2026-12-03 · Intake SMS consent and Signal House

- Added optional verbal SMS consent at vehicle intake and a repair-specific tracker invitation. The receipt preserves the respondent, collector, phone, time and exact bilingual script version. Local staging uses simulated delivery. [Intake walkthrough](local-development.md#test-intake-consent)
- Selected Signal House for SMS and MMS. The build plan tracks the staff code adapter migration, sender registration, approved scripts and controlled live delivery. [Phase 2 plan](build-plan.md)

## 2026-12-03 · Manager-approved lost-phone recovery

- Added an audited manager approval, immediate sign-out of old devices and a verified replacement-phone and password flow. The employee retains their staff identity, memberships and permissions. [Phase 2 plan](build-plan.md) · [Staging walkthrough](local-development.md#test-staff-codes)

## 2026-12-03 · Staff password recovery

- Added SMS password resets for staff who can receive texts at their verified number. Saving a new password ends earlier sessions. Bilingual staging coverage includes expired and reused codes. [Phase 2 plan](build-plan.md)

## 2026-12-03 · Phone usernames and staff passwords

- Manager-approved staff now verify their phone once by text, create a password and return with those credentials. English and Spanish staging tests cover activation and a second session without another text. Existing enrollees set their password through the same flow. [Phase 2 status](build-plan.md)

## 2026-12-03 · Staff sign-in codes

- Added ownership verification and staff sign-in by Twilio Verify SMS and Postmark email. Local staging exercised both languages and both channels with simulated delivery, including expired codes and replay. Controlled live delivery and production onboarding remain open. [Walkthrough](local-development.md#test-staff-codes) · [Phase 2 plan](build-plan.md)

## 2026-12-02 · Manager enrollment and mobile intake

- Added individually attributed staff enrollment, explicit desk access and three-field intake in English and Spanish. A matching open VIN requires a separate manager permission and a recorded reason. The bilingual staging run passed 19 unit tests, 12 database tests and four browser tests. Phone and email verification and consent evidence remain open. [Phase 2 status](build-plan.md#testing-practices-adopted-from-onyx) · [Try the flow](local-development.md#try-manager-enrollment-and-intake)

## 2026-12-02 · Phase 2 populated database upgrade

- Added optional VIN storage for legacy repair orders and separated web, worker and migration database permissions. Rehearsed the migration against a copy of local staging augmented with five repair states. Six orders, eight visits and six events survived the upgrade. A restricted web session handed off a repair and the restricted worker published its notice. [Test and operating instructions](local-development.md#rehearse-a-populated-database-upgrade)

## 2026-12-02 · Verification practices from Onyx

- Adopted a shared build-and-test command, a dependency advisory check, same-number repair isolation across shops, trial sign-in environment tests and a browser receipt identifying the winning employee and eligible recipients. The plan schedules restricted-role, populated migration, mobile accessibility, provider and restore checks with their features. [Verification plan and results](build-plan.md#testing-practices-adopted-from-onyx)

## 2026-12-02 · First persistent handoff

- Locked the command layer, job runner, private photo store, sign-in providers, server stack, translations and test tools. Postmark handles email codes. The build plan assigns requirements, tests, finish lines and approvals to seven phases. [Decisions](architecture-decisions.md) · [Build plan](build-plan.md)
- Verified the Next.js production build on isolated local staging with PostgreSQL 16. Two staff sessions submitted the same Paint handoff. The database recorded one completion and queued Detail once. Graphile Worker published two individual in-app notices. [Run the demo](local-development.md) · [Database and browser evidence](build-plan.md#evidence-for-the-first-milestone)

## 2026-12-02 · Mobile handoffs, department texting and build readiness

- The staff prototype opens on a compact vehicle queue. Staff can start or resume from the row, confirm a handoff by destination and open checklists and repair details as needed. Intake puts its three required fields first. [Staff workspace](../design/staff-workspace.html)
- Added department SMS handoffs and incoming compressed repair photos to the first-release specification. The proposed keywords, sender settings and Spanish drafts need shop approval. Ordinary customer replies still go to the desk. [Staff texting](access-and-messaging.md#department-texts-and-photo-replies) · [Acceptance scenarios](acceptance-criteria.md#at-11)
- Assessed readiness to start implementation at 7/10 and recommended isolated infrastructure prep followed by a persisted two-department handoff. [Build-readiness audit](build-readiness.md)

## 2026-12-01 · Mockups for the owner's answers

- The [staff workspace](../design/staff-workspace.html) now runs in English or Spanish. Choose the language at sign-in or in the new account panel. Interface text, department names, task checklists and system history translate. Staff-entered text stays as written.
- Added **Pass with minor correction** to the release review, with an internal note that never reaches the customer. RO-2136 shows a completed example.
- Added the account panel (language, signed-in devices, **Sign out of all devices**) and a manager **Staff access** list that can sign an employee out everywhere or disable the account.
- Intake records the customer's language and shows the consent script in that language.
- The [style guide](../design/style-guide.html) adds release review outcomes, signed-in devices, a rejected video upload, and an English and Spanish section covering the tracker, texts, the consent script and a staff queue. All Spanish is an AI draft pending [OP-16](open-questions.md).

## 2026-12-01 · Owner answers to the pre-build review

- **Hosting:** `app.trendsautocollision.com` runs on a DigitalOcean Droplet with DigitalOcean Managed PostgreSQL, which replaces Neon. Added [AD-18](architecture-decisions.md), revised AD-01, and narrowed AD-12 to deployment details. Recorded candidates for AD-13 to AD-15 and updated [production operations](production-operations.md).
- **Language:** Added [FR-16](foundational-requirements.md#fr-16) and [AT-16](acceptance-criteria.md#at-16) for English and Spanish, and [AD-19](architecture-decisions.md). Spanish text is AI-drafted and needs Trends approval before production use ([OP-16](open-questions.md)).
- **Staff devices:** Staff use personal phones and stay signed in with no expiration, with server-side revocation and **Sign out of all devices**. Updated [FR-04](foundational-requirements.md#fr-04), AT-04, the access rules and procedures, and added [AD-20](architecture-decisions.md).
- **Release review:** A reviewer can fix a small issue and record a pass with a minor correction. Updated [FR-06](foundational-requirements.md#fr-06), AT-06, the [workflow](workflow-and-release.md), the API contracts and procedures. Whether a note is required and whether management is alerted is pending ([OP-15](open-questions.md)).
- **Scope:** Photos only, with no limit on photos per order ([FR-07](foundational-requirements.md#fr-07), AT-07). No customer-facing completion date ([FR-10](foundational-requirements.md#fr-10)). No parallel departments, and rare off-site vendor work is recorded as a hold. Estimating integration is deferred.
- **New open questions:** [OP-13 and OP-14](open-questions.md) ask how the spec's final release review and manager-only QC corrections fit management's 14-step process. OP-17 confirms that the estimating software sends no customer texts. Added a settled-answers table to the [open questions](open-questions.md).
- The HTML mockups do not yet show Spanish, the minor-correction outcome or **Sign out of all devices**.

## 2026-12-01 · Management department guide and staff roster

- Recorded the management-supplied [12 departments, 19 staff and 14 shop activities](shop-departments-and-staff.md). Updated the foundation, staff procedures and acceptance scenarios for Office approvals, the two R&I queues, flexible Mechanical routing, alignment sequencing, QC corrections and delivery sign-off.
- Updated the [staff prototype](../design/staff-workspace.html) with roster previews, department duties, optional job classification, example routes and a QC correction flow. Named privileged grants and live presets still require management approval.

## 2026-12-01 · Staff workspace prototype

- Added connected [sign-in, multi-vehicle intake, department board, and admin overview mockups](ui-components.md#staff-workspace-prototype). The board supports task checklists, keyboard and touch actions, desktop drag and drop, and a separate final release review.

## 2026-12-01 · Finished website styling

- Aligned the guide and shared controls with the finished homepage and FAQ. The guide ships a static frame from the shop video and the same ExtraBold section heading font. Updated [FR-15](foundational-requirements.md#fr-15) and [AT-15](acceptance-criteria.md#at-15) to use the live dark surfaces as the reference.

## 2026-12-01 · Worked style guide examples

- Added the [staff and customer walkthrough](../design/style-guide.html#walk-intake) from three-field intake through a failed review, rework, a fresh passing review, and recorded pickup.
- Linked [queue, identity, gallery, timing and control examples](ui-components.md#worked-examples) to their acceptance checks. Names, publication times, sample images and local form responses illustrate the existing specification.

## 2026-12-01 · Platform design system and account identifiers

- Adopted the existing marketing frontend as the visual source for the separately hosted private platform. Added the [visual style guide](../design/style-guide.html), local brand assets and fonts, [global CSS and field components](ui-components.md), and linked FR-15 and AT-15.
- Confirmed required phone and optional email at customer intake and manager-authorized worker signup. Both customer and employee accounts support sign-in with either verified identifier. Updated the permissions, data/API contracts, staff procedures, and acceptance scenarios for both methods.

## 2026-11-30 · Initial Markdown specification

- Established the [foundational requirements](foundational-requirements.md) as the governing reference, with traceable procedures, technical contracts, and [acceptance scenarios](acceptance-criteria.md).
- Confirmed three-field intake before routing, order-specific workflow versions, shared department queues, individually attributed actions, and protection against duplicate handoffs.
- Reconciled final release with the shop’s paper inspection. Every order needs an authorized review. An optional QC stage and a separately recorded physical pickup can coexist with that rule.
- Confirmed visit-specific galleries, optional jacket uploads, independently published customer milestones, verified repair access, and separate timing measures for holds and overdue work.
- Confirmed automated Twilio messages and front-desk callbacks for MVP. Moved the expanded two-way SMS inbox to [future scope](future-scope.md).
- Recorded the [preferred stack and pending infrastructure decisions](architecture-decisions.md) and [outstanding shop approvals](open-questions.md).
