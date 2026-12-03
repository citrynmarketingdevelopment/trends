# Architecture decision log

This log records binding product and stack decisions and designs still being evaluated. The [foundation](foundational-requirements.md) defines the outcomes. The [build plan](build-plan.md) gives their implementation order and acceptance gates.

## Confirmed requirements and technology choices

| ID | Decision | Reason and consequence |
| --- | --- | --- |
| AD-01 | Use Next.js and React with TypeScript on Node.js, pnpm for package management, Prisma ORM with PostgreSQL, and Signal House for SMS and MMS. **Revised 2026-12-01:** DigitalOcean Managed PostgreSQL replaces the original choice of Neon PostgreSQL. See AD-18. | These are Trends’ preferred project technologies. Both private experiences belong on a Trends subdomain. The live marketing site is maintained separately. |
| AD-02 | Give every repair order its own versioned route and history. | Preset changes cannot rewrite work underway. One VIN can have multiple visits with different contacts, grants, photographs, and release decisions. |
| AD-03 | Assign an active stage to a department and attribute actions to individuals. | Any authorized team member can act. The original stage and the particular occurrence must still match when the server accepts a transition. |
| AD-04 | Require release authority and a separate review on every route. | Bakersfield has a Quality Control department. A route may include or skip its stage. Pickup readiness requires a passing release review after production. **Revised 2026-12-01:** the reviewer can fix a small issue and record a pass with a minor correction, without department rework ([FR-06](foundational-requirements.md#fr-06)). |
| AD-05 | Publish customer milestones independently of internal stages. | Private work and blocker information can evolve without accidentally sending a customer update. Only explicitly shared media become customer-visible. |
| AD-06 | Launch automated SMS and the monitored customer callback queue. **Revised 2026-12-02.** Department assignment texts support staff sign-in links, keyword handoffs and incoming repair photos. | Staff can work their own queue from a phone. Customer replies have a front-desk owner. A threaded customer-service inbox is a later phase. [Staff texting](access-and-messaging.md#department-texts-and-photo-replies) |
| AD-07 | Measure shop hours, holds, elapsed time, and overdue time separately. | Managers can distinguish customer waiting time from the time charged to a department threshold. |
| AD-16 | Adopt the approved `trends-frontend` identity on the separately hosted platform. | The marketing shell supplies the mark and type. The finished website supplies the Midnight canvas, Carbon working surfaces, Champagne detailing and Racing Red actions. Assets ship with the private project. [Brand and style](brand-and-style.md) |
| AD-17 | Require phone and allow optional email for customer intake and manager-authorized worker signup. Use the approved phone as the staff username with one-time SMS activation and a password. Customers can sign in with either verified identifier. | A person keeps one account when adding a sign-in method. Contact collection does not authorize a repair, assign a role, or grant messaging permission. [Account access](access-and-messaging.md) |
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

## Build decisions locked on 2026-12-02

This build adopts the stack in one pass. AD-12 through AD-15 replace the previous candidate list. Engineering selected Postmark from the two approved email options. The evidence column tracks implementation and rollout.

| ID | Locked choice | Evidence engineering must deliver |
| --- | --- | --- |
| AD-12 | Docker Compose runs the web app, migration job and worker. Caddy terminates HTTPS on the DigitalOcean server. Use isolated local staging for the first handoff milestone. Production uses the private Managed PostgreSQL connection under AD-18. | Health check, reviewed migrations, TLS, rollout and rollback rehearsal. |
| AD-13 | Signal House is the selected delivery service for phone challenges. Postmark delivers application-issued, expiring email codes over HTTPS. Store revocable sessions in PostgreSQL. | Before production, replace the legacy staff verification adapter and test challenge issuance, expiry, attempt limits and one-time use through Signal House. Both customer identifiers resolve to one customer account. Exercise one-time use, throttling, reassignment, device revocation and desk-assisted recovery. |
| AD-14 | Store original eligible photos and derived images in private DigitalOcean Spaces. Authorize each read and record the publication decision on the order. | Demonstrate private upload, compressed MMS import, jacket isolation and restoration of objects with their database records. Determine backup retention with OP-07/08. |
| AD-15 | Run graphile-worker against a direct PostgreSQL connection. Add a keyed job within the business transaction. Use unique per-event recipient records for delivery. | Competing handoffs, worker restart, replay, suppression and reconciliation of uncertain external sends. |
| AD-21 | Next.js App Router Server Actions call shared TypeScript commands. The server derives the actor from the session or verified staff conversation. Worker and webhook adapters use the same business rules. | One stage occurrence, receipt, audit event and assignment set across racing callers. |
| AD-22 | Use next-intl for English/Spanish catalogs, Vitest for unit and PostgreSQL integration tests, and Playwright for browser acceptance. | Catalog keys and arguments agree, real database writes serialize, and two independent staff sessions confirm the same visit. |

When adopting or replacing a design, record the date, decision owner, outcome, rationale, affected requirement IDs, and any replacement decision here. Preserve the prior decision and add the change to the [changelog](changelog.md). Service names suggested in the supplied HTML remain proposals unless adopted here.
