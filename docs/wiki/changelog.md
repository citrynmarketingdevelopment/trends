# Specification changelog

This log records decisions about the specification. Release of the software and completion of the shop trial are tracked separately.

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
