# Trends Collision Repair Management Platform

This is the product specification and developer reference for Trends Auto Collision Center’s repair management platform. It covers the private employee workspace and customer repair tracker planned for `app.trendsautocollision.com`, a subdomain of [trendsautocollision.com](https://trendsautocollision.com/), hosted on DigitalOcean. The first release serves individual customers at the Bakersfield shop, in English and Spanish.

**Start with the [foundational requirements](docs/wiki/foundational-requirements.md).** They define what the platform must do from three-field check-in through physical pickup. Use the guides below to find who acts, what changes on the repair order, and how to verify the outcome.

**[Open the visual style guide](docs/design/style-guide.html)** to see the approved Trends identity, download the mark, and try the shared form controls. This project packages its own copy of the visual assets for the private subdomain. The [brand guidelines](docs/wiki/brand-and-style.md) identify the approved marketing source and the [component reference](docs/wiki/ui-components.md) explains the CSS and React entry points.

**[Open the interactive staff workspace](docs/design/staff-workspace.html)** to try the department boards, multi-vehicle intake, and shop overview. It opens on Paint with 22 fictional repair orders across the shop. [Staff sign-in](docs/design/staff-workspace.html#login) offers English or Spanish, 19 roster previews and two fictional roles for privileged tasks.

**[Bakersfield departments, staff and repair process](docs/wiki/shop-departments-and-staff.md)** records management’s 12 departments, team memberships and 14 shop activities. Use it when configuring queues or confirming who can act at a handoff.

The public frontend will link customers to the tracker on this app’s separately hosted subdomain. Customer intake and manager-authorized worker signup require a phone number and accept an optional email. The sign-in contract supports either verified identifier. [Account and repair access](docs/wiki/access-and-messaging.md)

## Find a task

| If you are… | Start here |
| --- | --- |
| Checking in a car, attaching a jacket photo, calling a customer back, or recording pickup | [Shop procedures](docs/wiki/shop-procedures.md) |
| Working a department queue, placing a hold, or handing off a car | [Shop procedures](docs/wiki/shop-procedures.md) and [workflow and release rules](docs/wiki/workflow-and-release.md) |
| Reviewing a release, correcting a route, or investigating an overdue car | [Workflow and release rules](docs/wiki/workflow-and-release.md) and [management procedures](docs/wiki/shop-procedures.md) |
| Granting access, publishing a photo, or handling texts and replies | [Access and messaging](docs/wiki/access-and-messaging.md) |
| Designing a screen or implementing intake, worker enrollment, or sign-in fields | [Shared UI components](docs/wiki/ui-components.md) and [account contracts](docs/wiki/data-and-api.md#contact-fields-and-sign-in) |
| Implementing a feature | [Foundation](docs/wiki/foundational-requirements.md), [data and API contracts](docs/wiki/data-and-api.md), and [architecture decisions](docs/wiki/architecture-decisions.md) |
| Preparing a release or running the shop trial | [Production operations](docs/wiki/production-operations.md) and [acceptance criteria](docs/wiki/acceptance-criteria.md) |

## Scope and decisions

- [MVP scope](docs/wiki/mvp-scope.md) defines the first release and the transition for cars already in the shop.
- [Future scope](docs/wiki/future-scope.md) records expansion candidates, including the two-way SMS inbox.
- [Open questions and approvals](docs/wiki/open-questions.md) identifies who needs to settle each outstanding decision and when it matters.
- [Architecture decision log](docs/wiki/architecture-decisions.md) records confirmed choices, proposed designs, and pending infrastructure selections.
- [Changelog](docs/wiki/changelog.md) records changes to the specification.

## Maintaining this wiki

Use **Confirmed requirement** for an agreed outcome, **Proposed implementation** for an engineering design awaiting adoption, **Illustrative example** for sample data or wording, and **Pending client approval** for a decision Trends owns. Infrastructure selections awaiting engineering review appear as **Pending architecture decision** in the decision log.

When a rule changes, update its stable foundation ID first. In the same change, reconcile its procedures, state transitions, contracts, scope, and acceptance scenario. Record the decision and changelog entry. The supplied v3 intake reference informed this specification. The decisions recorded here govern where that reference offers alternatives.
