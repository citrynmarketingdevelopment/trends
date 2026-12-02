# Architecture decision log

This log identifies binding product and stack decisions, proposed ways to implement them, and vendor selections that remain open. The [foundation](foundational-requirements.md) defines the observable outcomes. The [data and API reference](data-and-api.md) specifies the proposed interfaces.

## Confirmed requirements and technology choices

| ID | Decision | Reason and consequence |
| --- | --- | --- |
| AD-01 | Use Next.js and React with TypeScript on Node.js, pnpm for package management, Prisma ORM with PostgreSQL, and Twilio for messaging. **Revised 2026-12-01:** DigitalOcean Managed PostgreSQL replaces the original choice of Neon PostgreSQL. See AD-18. | These are Trends’ preferred project technologies. Both private experiences belong on a Trends subdomain. The live marketing site is maintained separately. |
| AD-02 | Give every repair order its own versioned route and history. | Preset changes cannot rewrite work underway. One VIN can have multiple visits with different contacts, grants, photographs, and release decisions. |
| AD-03 | Assign an active stage to a department and attribute actions to individuals. | Any authorized team member can act. The original stage and the particular occurrence must still match when the server accepts a transition. |
| AD-04 | Require release authority and a separate review on every route. | Bakersfield has a Quality Control department. A route may include or skip its stage. Pickup readiness requires a passing release review after production. **Revised 2026-12-01:** the reviewer can fix a small issue and record a pass with a minor correction, without department rework ([FR-06](foundational-requirements.md#fr-06)). |
| AD-05 | Publish customer milestones independently of internal stages. | Private work and blocker information can evolve without accidentally sending a customer update. Only explicitly shared media become customer-visible. |
| AD-06 | Launch automated SMS and the monitored callback queue first. | Customers’ replies have a front-desk owner from day one. The expanded two-way inbox is a separate phase. |
| AD-07 | Measure shop hours, holds, elapsed time, and overdue time separately. | Managers can distinguish customer waiting time from the time charged to a department threshold. |
| AD-16 | Adopt the approved `trends-frontend` identity on the separately hosted platform. | The marketing shell supplies the mark and type. The finished website supplies the Midnight canvas, Carbon working surfaces, Champagne detailing and Racing Red actions. Assets ship with the private project. [Brand and style](brand-and-style.md) |
| AD-17 | Require phone and allow optional email for customer intake and manager-authorized worker signup. Support sign-in with either verified identifier for both audiences. | A person keeps one account when adding a sign-in method. Contact collection does not authorize a repair, assign a role, or grant messaging permission. [Account access](access-and-messaging.md) |
| AD-18 | **2026-12-01 · Trends owner.** Serve the application at `app.trendsautocollision.com` from a DigitalOcean Droplet. Use DigitalOcean Managed PostgreSQL in the same region and private network as the Droplet. Trends owns the vendor accounts and pays for them on a company card. | Replaces the open hosting choice in AD-12 and the Neon database in AD-01. A long-running worker process can run beside the web application. The database accepts connections only from the application's private network. Affects [FR-14](foundational-requirements.md#fr-14) and [FR-15](foundational-requirements.md#fr-15). [Production operations](production-operations.md) |
| AD-19 | **2026-12-01 · Trends owner.** Provide the staff workspace, customer tracker and customer texts in English and Spanish. | Bakersfield customers and staff need both languages. Keep all interface and message text in translation catalogs from the first screen, with an approval status for each Spanish string. [FR-16](foundational-requirements.md#fr-16) |
| AD-20 | **2026-12-01 · Trends owner.** Staff use personal phones and stay signed in with no session expiration. | Keep sessions in the database so a sign-out, an account disable, "sign out of all devices" or a reassigned identifier ends access on the next request. Managers disable the account on an employee's last day. Affects [FR-04](foundational-requirements.md#fr-04) and [FR-13](foundational-requirements.md#fr-13). |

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
| AD-12 | **Provider settled by AD-18 (DigitalOcean).** Engineering documents the deployment topology: a separate staging Droplet and database, container build and rollout, secret storage, firewall and TLS. | Isolated environments, secret management, monitoring, rollout and recovery path. |
| AD-13 | Engineering selects the authentication/session implementation and email challenge delivery service. Sessions must be stored in the database and revocable to meet AD-20. Candidates: Twilio Verify for phone codes, and an HTTPS email API such as Postmark or Resend, because DigitalOcean restricts outbound SMTP from Droplets. | Demonstrate ordinary sign-in by either verified phone or verified email, phone-only enrollment, desk-assisted claims, persistent staff sessions, revocation across channels and devices, and shared-identifier handling. |
| AD-14 | Engineering selects private media storage and protection services. Candidate: a private DigitalOcean Spaces bucket with no CDN. Confirm versioning, or replicate objects to a second location, so photos can be restored. | Private upload and read controls, safe image processing of phone photos, backup, restoration, and retention by category. |
| AD-15 | Engineering selects background job execution and scheduling. Candidate: a worker process on the Droplet with a PostgreSQL-backed queue that can enqueue inside the same transaction as the business change (AD-09). | Durable retries, duplicate suppression, visibility into stuck work, and reconciliation of uncertain provider outcomes. |

When adopting or replacing a design, record the date, decision owner, outcome, rationale, affected requirement IDs, and any replacement decision here. Preserve the prior decision and add the change to the [changelog](changelog.md). Service names suggested in the supplied HTML remain proposals unless adopted here.
