# Build readiness · December 2, 2026

**Readiness to build is now 9/10.** The pre-build audit scored 7/10. Locking the stack raised platform decisions to 2/2. The first migrated database, production build, worker and concurrent handoff tests raised delivery and verification to 2/2. Workflow decisions remain 1/2 while the manager identifies who can release a car and who can authorize QC rework. Engineering can proceed with accounts and intake. Production launch still depends on sender registration, Spanish copy approval, a restore drill and manager sign-off. [Milestone evidence and launch gates](build-plan.md) · [Outstanding decisions](open-questions.md)

## Pre-build baseline · 7/10

Each area earns up to two points for decisions and evidence an engineer can use to begin implementation. This table records the checkout before the first infrastructure changes on December 2.

| Area | Score | Evidence and remaining work |
| --- | --- | --- |
| Shop scope and data model | 2/2 | A repair is one visit. The wiki defines 12 departments, route occurrences, history, permission boundaries and acceptance scenarios. [Shop roster](shop-departments-and-staff.md) · [Data contracts](data-and-api.md) |
| Staff interaction design | 2/2 | The phone prototype exercises queue actions, Office checks, final review and intake. It includes English/Spanish strings, translated shop fields, structured history, minor corrections, device controls and customer-language consent. Validate the handoff with actual employees on their phones. [Staff prototype](../design/staff-workspace.html) |
| Workflow decisions | 1/2 | Ordinary handoffs have explicit rules. The manager still needs to settle who releases the car after Detail, who can reroute a QC failure, and which employees receive privileged access. [OP-02, OP-13 and OP-14](open-questions.md) |
| Platform decisions | 1/2 | Next.js, pnpm, Prisma, a DigitalOcean Droplet, Managed PostgreSQL and Twilio are chosen. The deployment topology, revocable auth/email implementation, private media storage and durable worker still need engineering decisions and staging evidence. [AD-12 through AD-15 and AD-18](architecture-decisions.md) |
| Delivery and verification | 1/2 | The wiki gives testable outcomes for concurrency, opt-outs, media privacy and recovery. The checkout contains no package manifest or lockfile, application entry point, Prisma schema/migration, CI workflow or deployable worker. There is no build, restore drill or shop-trial result to verify here. [Operations](production-operations.md) · [Acceptance criteria](acceptance-criteria.md) |

**Implemented application maturity at baseline was about 2/10.** The assets then available were the brand, CSS, contact/sign-in fields, interactive staff mockup and customer tracker walkthrough. The current application adds a persistent staging queue alongside those prototypes. [Shared components](../../src/components/identity-fields.tsx) · [Prototype fixtures](../design/staff/sample-data.js) · [Tracker walkthrough](../design/style-guide.html)

## What the prototype demonstrated

In Chromium at 375 × 812, the first Paint vehicle moved from 532 to 181 pixels below the top of the page. From the queue, **Hand off → Confirm handoff** moved the Mazda into Detail. The last Paint-only repair went to final release review. A held repair required resuming, and Office required its approvals/parts check.

Browser checks also exercised Spanish system history with an English staff note, customer-language consent, minor-correction review, sign-out across devices and read-only cross-department access. The queue and confirmation fit at 320px with enlarged text, in phone landscape and on tablet and desktop. A second run in mobile WebKit confirmed the Spanish handoff and department switch. These checks used local fixtures. The server, SMS/MMS delivery and gallery processing still need implementation and integration tests.

## Recommendations from the pre-build audit

| When | Owner and work | Evidence to move on |
| --- | --- | --- |
| Start now | Engineering sets up a reproducible pnpm/Next.js build, Prisma migrations, local PostgreSQL and CI. Plan the isolated staging network, database, secrets, private media and web/worker processes on the chosen DigitalOcean platform. Use the Trends-owned account for provisioning and identify the DNS owner before publishing a hostname. | A clean checkout builds, migrates an empty development database and runs a health check. Staging uses synthetic records and controlled message recipients. [Operations](production-operations.md) |
| First working flow | Engineering seeds two department identities and one repair. Implement sign-in and revocation, one active visit, version-checked start and completion, an audit entry and a durable notification intent in the same transaction. | Two workers attempt the same handoff. Only one succeeds. After a restart, the next queue, actor, history and pending alert agree. [AT-04 and AT-05](acceptance-criteria.md#at-04) |
| Before implementing QC and release | The shop manager identifies who may return a QC failure, which inspection authorizes readiness, and who may sign it. Record the minor-correction note and alert policy. | The permission matrix and both return-for-rework and pass scenarios reflect the same shop decision. [OP-02 and OP-13 through OP-15](open-questions.md) |
| Before enabling staff texts | Engineering proves the SMS/MMS sender with an English and a Spanish test employee, including a stale reply and a compressed private photo. Trends reviews Spanish copy and approves the reply terms. | A keyword and an app tap racing on the same visit produce one handoff. A worker can identify the right vehicle in a multi-car text thread. The shop signs off on photo readability and access. [Messaging scenarios](acceptance-criteria.md#at-11) · [Open decisions](open-questions.md) |
| Before live shop traffic | Run one repair from check-in through physical pickup on staff phones. Include a customer claim, publication, opt-out and a failure/rework. Restore the database and media together in isolation and record the measured recovery point and recovery time. | Manager acceptance, approved templates, named incident owners and a successful restore against agreed targets. [Shop trial](acceptance-criteria.md) · [Recovery procedure](production-operations.md#back-up-and-prove-recovery) |
