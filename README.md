# Trends Collision Repair Management Platform

This repository contains the application and product specification for Trends Auto Collision Center. The first working flow is a bilingual staff queue backed by PostgreSQL. The planned production release adds a customer repair tracker and serves the Bakersfield shop at `app.trendsautocollision.com` on DigitalOcean.

**Start with the [foundational requirements](docs/wiki/foundational-requirements.md).** They define what the platform must do from three-field check-in through physical pickup. Use the guides below to find who acts, what changes on the repair order, and how to verify the outcome.

**Run the application.** Follow the local setup to start PostgreSQL, apply migrations, seed RO-2142 and sign in as two Paint employees. Isolated local staging has passed a real two-session handoff from Paint to Detail. The build plan lists the next six phases and the four gates before live shop use. [Setup and tests](docs/wiki/local-development.md) · [Build plan](docs/wiki/build-plan.md) · [Readiness audit](docs/wiki/build-readiness.md)

**Verify a change.** With a migrated test database, run `pnpm check` for the production build, types, unit tests and PostgreSQL tests. With the app and worker running, run `pnpm test:e2e`. The handoff test checks which employee won and exactly who received the vehicle. CI is configured to retain its synthetic receipt for 14 days. [Test commands](docs/wiki/local-development.md#run-tests) · [Testing practices adopted from Onyx](docs/wiki/build-plan.md#testing-practices-adopted-from-onyx)

**[Open the visual style guide](docs/design/style-guide.html)** to see the approved Trends identity, download the mark, and try the shared form controls. This project packages its own copy of the visual assets for the private subdomain. The [brand guidelines](docs/wiki/brand-and-style.md) identify the approved marketing source and the [component reference](docs/wiki/ui-components.md) explains the CSS and React entry points.

**[Open the interactive staff workspace](docs/design/staff-workspace.html)** to try the mobile Paint queue. Choose **Hand off** on the Mazda CX-5 and confirm **Detail** as its destination. The mockup includes 23 fictional repair orders, multi-vehicle intake and the shop overview. [Staff sign-in](docs/design/staff-workspace.html#login) offers English or Spanish, 19 roster previews and two fictional roles for privileged tasks.

**[Bakersfield departments, staff and repair process](docs/wiki/shop-departments-and-staff.md)** records management’s 12 departments, team memberships and 14 shop activities. Use it when configuring queues or confirming who can act at a handoff.

The public frontend will link customers to the tracker on this app’s separately hosted subdomain. Customer intake and manager-authorized worker signup require a phone number and accept an optional email. Staff sign in with their phone number and password. Customers can use either verified identifier. [Account and repair access](docs/wiki/access-and-messaging.md)

## Find a task

**Try customer sign-in.** Open `/tracker` on local staging and use a verified text or email code to access the same synthetic customer account. [Staging walkthrough](docs/wiki/local-development.md#try-returning-customer-sign-in)

**Try staff sign-in.** After manager approval, verify the enrolled phone by text and create a password. Use that phone and password on subsequent visits. [Staging walkthrough](docs/wiki/local-development.md#test-staff-codes)

**Try SMS consent at intake.** Record who answered, choose the English or Spanish script used, and save the repair. The local SMS simulator receives a tracker invitation only for a consenting repair. Staff codes and invitations use the Signal House adapter. Staging sends both to the loopback simulator. [Staging test](docs/wiki/local-development.md#test-intake-consent) · [Provider rollout](docs/wiki/build-plan.md)

**Try Phase 2 enrollment and intake.** Sign in as the synthetic manager, approve an employee and grant desk access. In a separate session, that employee can check in a vehicle with its VIN, customer name and phone in English or Spanish. The manager and desk actions have separate audit receipts. [Local staging walkthrough](docs/wiki/local-development.md#try-manager-enrollment-and-intake)

**Phase 2 migration verification.** The intake VIN migration passed against an isolated copy of populated staging. Each vehicle kept its version, queue and individually attributed history. Run `pnpm test:migration` to repeat the Phase 1 upgrade with disposable data and the web and worker database roles. [Setup and staging-copy commands](docs/wiki/local-development.md#rehearse-a-populated-database-upgrade)

| If you are… | Start here |
| --- | --- |
| Checking in a car, attaching a jacket photo, calling a customer back, or recording pickup | [Shop procedures](docs/wiki/shop-procedures.md) |
| Working a department queue, placing a hold, or handing off a car | [Shop procedures](docs/wiki/shop-procedures.md) and [workflow and release rules](docs/wiki/workflow-and-release.md) |
| Reviewing a release, correcting a route, or investigating an overdue car | [Workflow and release rules](docs/wiki/workflow-and-release.md) and [management procedures](docs/wiki/shop-procedures.md) |
| Granting access, publishing a photo, or handling texts and replies | [Access and messaging](docs/wiki/access-and-messaging.md) |
| Sending a department assignment, handing off by keyword or adding a photo by text | [Staff SMS and MMS](docs/wiki/access-and-messaging.md#department-texts-and-photo-replies) |
| Designing a screen or implementing intake, worker enrollment, or sign-in fields | [Shared UI components](docs/wiki/ui-components.md) and [account contracts](docs/wiki/data-and-api.md#contact-fields-and-sign-in) |
| Implementing a feature | [Phases and tests](docs/wiki/build-plan.md), [coding rules](AGENTS.md), and [data and API contracts](docs/wiki/data-and-api.md) |
| Preparing a release or running the shop trial | [Production operations](docs/wiki/production-operations.md) and [acceptance criteria](docs/wiki/acceptance-criteria.md) |

## Scope and decisions

- [MVP scope](docs/wiki/mvp-scope.md) defines the first release and the transition for cars already in the shop.
- [Future scope](docs/wiki/future-scope.md) records expansion candidates, including the two-way front-desk inbox for customer conversations.
- [Open questions and approvals](docs/wiki/open-questions.md) identifies who needs to settle each outstanding decision and when it matters.
- [Architecture decision log](docs/wiki/architecture-decisions.md) records the locked stack and verification still due for each choice.
- [Changelog](docs/wiki/changelog.md) records changes to the specification.

## Maintaining this wiki

Use **Confirmed requirement** for an agreed outcome, **Proposed implementation** for an engineering design awaiting adoption, **Illustrative example** for sample data or wording, and **Pending client approval** for a decision Trends owns.

When a rule changes, update its stable foundation ID first. In the same change, reconcile its procedures, state transitions, contracts, scope, and acceptance scenario. Record the decision and changelog entry. The supplied v3 intake reference informed this specification. The decisions recorded here govern where that reference offers alternatives.
