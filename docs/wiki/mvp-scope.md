# MVP scope

**Confirmed requirement.** The first release covers the private mobile-friendly shop workspace and the signed-in retail customer tracker for the Bakersfield shop. Customers may pay directly or have an insurance claim. Staff continue to estimate and manage supplements in the shop’s existing system. The public marketing website is already live.

| Area | What the first release must let someone do | Source |
| --- | --- | --- |
| Intake | Save with required VIN, name, and phone. Email is optional. Find unrouted cars, review a duplicate open VIN with a manager, log consent, and send an eligible invite. | [FR-01](foundational-requirements.md#fr-01) |
| Production | Configure departments and presets at the shop. Attach a snapshot, work shared queues, hold and resume, hand off automatically, and reroute with retained history. | [FR-02](foundational-requirements.md#fr-02) through [FR-05](foundational-requirements.md#fr-05) |
| Release | Record the authorized paper inspection result, pass with a minor correction the reviewer fixed, resolve other failures through rework, send an eligible ready notice on pass, and record actual pickup. | [FR-06](foundational-requirements.md#fr-06) |
| Documentation | Maintain one profile per repair. Capture any number of mobile repair photos, attach an optional restricted jacket photo, and publish selected repair photos. Photos only, no video. | [FR-07](foundational-requirements.md#fr-07) |
| Management | Enroll staff, configure permissions and operating rules, see department workloads and exceptions, inspect audit history, and distinguish total wait from overdue time. | [FR-08](foundational-requirements.md#fr-08), [FR-12](foundational-requirements.md#fr-12) |
| Accounts and access | Enroll a worker with a required phone and optional email under manager authority. Staff verify the approved phone once and use it as their username with a password. Customers can use either verified identifier. Customers claim individual repairs and see their published progress, history, and photos. | [FR-04](foundational-requirements.md#fr-04), [FR-09](foundational-requirements.md#fr-09), [FR-10](foundational-requirements.md#fr-10) |
| Communications | Text eligible members when a vehicle enters their queue. Let them open the app, start or hand off work by keyword, and text a photo for compression into the private repair gallery. Send eligible customer invitations, milestone texts and management alerts. Honor opt-outs and give the desk a queue for customer callbacks. | [FR-11](foundational-requirements.md#fr-11), [staff texting](access-and-messaging.md#department-texts-and-photo-replies) |
| Operations | Run at `app.trendsautocollision.com` on a DigitalOcean Droplet with DigitalOcean Managed PostgreSQL. Enforce private access, preserve committed handoffs through delivery failures, monitor queues, deploy safely, and restore records and attachments together. Set no product limits on orders, staff or photos. | [FR-13](foundational-requirements.md#fr-13), [FR-14](foundational-requirements.md#fr-14) |
| Visual identity | Deliver both private workspaces in the approved Trends utility theme, with locally hosted brand assets and accessible shared components. | [FR-15](foundational-requirements.md#fr-15) |
| Language | Offer the staff workspace, customer tracker and customer texts in English and Spanish, with Trends-approved Spanish text. | [FR-16](foundational-requirements.md#fr-16) |

The first release does not show customers an estimated completion date, does not integrate with the estimating software, and does not run two departments on a car at once.

## Bringing existing cars onto the board

Use management’s [Bakersfield roster and activity guide](shop-departments-and-staff.md) for the initial department setup. Office recognizes insurance, dealership and out-of-pocket jobs and can classify an order after intake. Staff use existing tools and paperwork for approvals, estimates, supplements and billing. The launch customer tracker serves individually authorized retail customers. Organizational dealership accounts remain in [future scope](future-scope.md).

Management sets up actual departments, routes, permissions, shop hours, and thresholds. Authorized staff manually enter open cars, verify the current department, and record where tracking began. Use explicit initialization for work already in progress. Earlier stages or timings that staff cannot verify remain unknown. Staff choose whether to invite each existing customer after checking consent. This avoids artificial handoffs, invented times, and a batch of unexpected customer texts.

## Release acceptance

The manager-led trial uses staff members' own phones, representative orders in English and Spanish, and controlled notification recipients. Follow the [acceptance guide](acceptance-criteria.md) and [operational verification](production-operations.md) before enabling live traffic. Product acceptance covers both the shop’s daily tasks and the system’s behavior when a request, upload, or message fails. Track setup values and evidence awaiting approval in the [open questions](open-questions.md).
