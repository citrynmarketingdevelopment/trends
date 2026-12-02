# Architecture decision log

This log identifies binding product and stack decisions, proposed ways to implement them, and vendor selections that remain open. The [foundation](foundational-requirements.md) defines the observable outcomes. The [data and API reference](data-and-api.md) specifies the proposed interfaces.

## Confirmed requirements and technology choices

| ID | Decision | Reason and consequence |
| --- | --- | --- |
| AD-01 | Use Next.js and React with TypeScript on Node.js, pnpm for package management, Prisma ORM with Neon PostgreSQL, and Twilio for messaging. | These are Trends’ preferred project technologies. Both private experiences belong on a Trends subdomain. The live marketing site is maintained separately. |
| AD-02 | Give every repair order its own versioned route and history. | Preset changes cannot rewrite work underway. One VIN can have multiple visits with different contacts, grants, photographs, and release decisions. |
| AD-03 | Assign an active stage to a department and attribute actions to individuals. | Any authorized team member can act. The original stage and the particular occurrence must still match when the server accepts a transition. |
| AD-04 | Require release authority and a separate review on every route. | Bakersfield has a Quality Control department. A route may include or skip its stage. Pickup readiness requires a passing release review after production. |
| AD-05 | Publish customer milestones independently of internal stages. | Private work and blocker information can evolve without accidentally sending a customer update. Only explicitly shared media become customer-visible. |
| AD-06 | Launch automated SMS and the monitored callback queue first. | Customers’ replies have a front-desk owner from day one. The expanded two-way inbox is a separate phase. |
| AD-07 | Measure shop hours, holds, elapsed time, and overdue time separately. | Managers can distinguish customer waiting time from the time charged to a department threshold. |
| AD-16 | Adopt the approved `trends-frontend` identity on the separately hosted platform. | The marketing shell supplies the mark and type. The finished website supplies the Midnight canvas, Carbon working surfaces, Champagne detailing and Racing Red actions. Assets ship with the private project. [Brand and style](brand-and-style.md) |
| AD-17 | Require phone and allow optional email for customer intake and manager-authorized worker signup. Support sign-in with either verified identifier for both audiences. | A person keeps one account when adding a sign-in method. Contact collection does not authorize a repair, assign a role, or grant messaging permission. [Account access](access-and-messaging.md) |

The [December 1 management update](shop-departments-and-staff.md) establishes the initial shop configuration under AD-02, AD-03 and AD-04. R&I Disassembly and R&I Reassembly have distinct department identities. The three Office activities share one membership list. Production preset publication and named privileged grants remain open under OP-02.

## Proposed implementation decisions

| ID | Proposal | Reason | Verification before adoption |
| --- | --- | --- | --- |
| AD-08 | Keep an empty initial order-route revision. On attachment or rerouting, create an order-owned revision and refer to individual stage occurrences. | Preserves an auditable route even when the preset changes, stages repeat, or an order has yet to be routed. | Trace an unrouted intake through a normal handoff and a return to the same department. |
| AD-09 | Apply a guarded stage transition, audit entry, and durable notification intent in one database transaction. Use request and event identifiers on retries. | The shop can keep working through an SMS failure, and concurrent completions cannot advance twice. | Exercise two workers, replay after timeout, and a worker crash while sending. |
| AD-10 | Serve customer-specific response shapes and authorize private photo downloads after checking the repair grant or staff capability. | A shared gallery and shared phone numbers must preserve order and document boundaries. | Test a second repair for the same VIN and an unauthorized jacket download. |
| AD-11 | Keep application events, interpreted delivery outcomes, and inbound follow-up tasks distinct. | A delivery callback cannot advance production. A retry of an inbound webhook cannot create duplicate callback work. | Deliver duplicate and out-of-order callbacks, including an opt-out. |

## Pending architecture decisions

| ID | Decision and owner | Evidence needed |
| --- | --- | --- |
| AD-12 | Engineering selects application hosting and deployment topology with Trends. | Subdomain support, isolated environments, secret management, monitoring, rollout and recovery path. |
| AD-13 | Engineering selects the authentication/session implementation and email challenge delivery service. | Demonstrate ordinary sign-in by either verified phone or verified email, phone-only enrollment, desk-assisted claims, revocation across channels, and shared-identifier handling. |
| AD-14 | Engineering selects private media storage and protection services. | Private upload and read controls, safe image processing, backup, restoration, and retention by category. |
| AD-15 | Engineering selects background job execution and scheduling. | Durable retries, duplicate suppression, visibility into stuck work, and reconciliation of uncertain provider outcomes. |

When adopting or replacing a design, record the date, decision owner, outcome, rationale, affected requirement IDs, and any replacement decision here. Preserve the prior decision and add the change to the [changelog](changelog.md). Service names suggested in the supplied HTML remain proposals unless adopted here.
