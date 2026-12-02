# Bakersfield departments, staff and repair process

**Management-supplied shop facts, received December 1, 2026.** Trends supplied the team assignments in *Trends Staff.xlsx*, worksheet **Staff**, cells **C1:N7**. *Trends Departments.docx*, activities **1–14**, describes the work and usual sequence. The roster has 19 distinct first names and 31 memberships across 12 departments. Office appears three times in the process. R&I Disassembly and R&I Reassembly have separate queues and the same three team members.

## Department roster

| Department | Staff as listed by management |
| --- | --- |
| Office | Will, Paul, Manuel, Eissa, Sara, Enedina |
| Estimating | Will, Paul, Eissa |
| R&I Disassembly | Ben, Cesar, Karlos |
| Frame | Tony |
| Bodywork | Hugo, Tony |
| Prep | Cristian, Mario |
| Paint | JJ |
| R&I Reassembly | Ben, Cesar, Karlos |
| Mechanical | Ronnie |
| Tires / Wheels / Alignment | Ronnie, Victor |
| Quality Control | Paul, Manuel, Will, Eissa |
| Detail | Huver, Carlos, Daniel |

The roster’s **Tire** column covers the tire, wheel and alignment activity in the department guide. The **R & I Resassembly** column is displayed as **R&I Reassembly**, following the department guide. First names are display labels. For enrollment, management confirms each individual’s identity, required phone, optional email and effective capabilities against a stable employee ID. A multi-department employee uses one account.

## Shop process

The sequence below is management’s reference for planning each job. The repair plan selects the applicable visits. Mechanical work can move earlier. Complete wheel alignment after related structural and suspension repairs.

| Step | Activity | Work and handoff |
| --- | --- | --- |
| 1 | Office / Vehicle Check-In | Gather vehicle and customer or dealership contact details. Identify the job type. For insurance, collect the insurer, claim number, adjuster details and existing estimate. Record condition, intake photos, mileage and keys. Open the order and obtain the necessary authorization. |
| 2 | Estimating / Initial Inspection | Inspect damage, prepare or review the initial estimate, and identify repairs, parts and departments. Perform a pre-repair scan or initial diagnostics where applicable and submit the estimate for approval. |
| 3 | R&I / Disassembly | Remove and label parts to expose the damage. Photograph hidden damage, revise the plan for additional labor or parts, and submit a supplement or revised estimate when needed. |
| 4 | Office / Approvals and Parts | Obtain the applicable approvals below. Order and track parts. Verify that received parts are correct and undamaged. Release the job to its next department when the necessary approvals and parts are available. |
| 5 | Frame / Structural | Measure and inspect affected structure. Use the frame machine when required, complete structural repairs or replacement to the plan, and verify measurements before handoff. |
| 6 | Bodywork | Repair dents and repair or replace damaged panels. Test-fit parts, check alignment and gaps, and inspect the work before prep. |
| 7 | Prep | Sand repaired or replacement panels. Prime and block-sand as needed, clean, mask, and inspect the surfaces before paint. |
| 8 | Paint / Refinish | Match and prepare materials. Apply sealer, color and clear coat as required, blend adjacent panels when needed, allow curing, and inspect the finish. |
| 9 | R&I / Reassembly | Reinstall removed components, including trim, lights, handles and bumpers. Replace related hardware as needed. Verify fitment, panel gaps and operation. |
| 10 | Mechanical / Diagnostics | Address affected systems such as suspension, steering, brakes, cooling and A/C. Perform post-repair scans and required calibrations. Resolve outstanding issues and verify operation. |
| 11 | Tires / Wheels / Alignment | Inspect tires and wheels, make authorized repairs or replacements, and mount and balance as needed. Align after related structural and suspension work, then verify the results. |
| 12 | Quality Control | Inspect the completed work against the order. Check bodywork, paint, fitment, vehicle functions, required scans, calibrations and alignment. Road-test when appropriate. Refer corrections to the responsible department. |
| 13 | Detail / Delivery Preparation | Wash and clean the vehicle, remove repair dust, masking and residue, complete final finish touch-ups, and check presentation. |
| 14 | Office / Billing and Delivery | Finalize the invoice and repair paperwork and confirm applicable payment arrangements. After authorized release, notify the appropriate contact, review the repairs and applicable care and warranty information, obtain delivery sign-off, hand over the vehicle, and close the order. |

### Approval and payment by job type

| Job type | Before authorized repair work | At delivery |
| --- | --- | --- |
| Insurance | Coordinate the estimate and any supplements with the insurer. Obtain the customer’s authorization for the work. | Confirm insurer payment and any applicable deductible. |
| Dealership | Obtain approval from the dealership’s authorized contact. | Confirm dealership billing arrangements and arrange delivery with the authorized contact. |
| Out-of-pocket | Obtain the customer’s approval of the estimate and additional repairs. | Confirm the customer’s payment and delivery sign-off. |

## How the platform represents the work

- **Confirmed intake rule.** Office can save a visit with VIN, customer or authorized contact name, and phone. Email is optional. The order starts in **Awaiting Workflow** with an empty route. Staff complete the shop’s physical check-in duties and may attach jacket photos. Conditions, photos, keys, mileage, job classification and outside references do not add required software intake fields.
- **Configured workflows.** Office check-in is an intake action. **Office / Approvals and Parts** can own a routed production visit. Office billing and handover use the release and delivery procedures. The three activities share one Office roster. An applicable part or approval blocker keeps the vehicle with its current department until resolved.
- **QC and release.** When QC finds a defect, record the issue and use an authorized manager’s reasoned reroute for correction. Preserve the interrupted visit and record a fresh inspection when the car returns. Completing a routed QC visit hands off to the next configured department, often Detail. Every route, including a route that skips QC, requires a separate authorized review after its last production visit. A passing review enables readiness and eligible pickup communication. A reviewer can fix a small issue and pass the car without department rework. Office records **Delivered** at physical handover. **Pending:** management's guide has QC return cars itself and Office announce readiness at billing, with no separate review step. [OP-13 and OP-14](open-questions.md) must settle how the spec's release review and QC corrections map to that process.
- **Scope.** Staff can identify dealership work and follow its approval and billing arrangements internally. Individual retail grants govern the launch tracker. A dealer billing contact alone grants no portal or SMS access. Office uses its existing dealership contact process. Estimating, supplements, financial transactions and detailed physical paperwork continue in the existing shop systems.
- **Illustrative prototype.** Open the [staff workspace](../design/staff-workspace.html) for department boards and the [shop overview](../design/staff-workspace.html#overview) for the 14 activities and roster. Sample presets, task controls, time limits, sign-in contacts and repair events illustrate this specification. The prototype’s fictional manager and intake worker demonstrate privileged actions. Named roster previews exercise ordinary department work.
- **Pending management approval.** Confirm the production presets, time limits, enrollment details and named grants for management, intake and pickup, release review, preset and customer publication, and restricted documents. A roster entry alone authorizes none of those privileges. [Open questions](open-questions.md)

Use the [foundational requirements](foundational-requirements.md) for software behavior and the [shop procedures](shop-procedures.md) for operator actions.
