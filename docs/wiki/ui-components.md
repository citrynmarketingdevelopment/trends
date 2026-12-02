# Global CSS and component rules

Use the [visual style guide](../design/style-guide.html) for rendered examples and the [brand guide](brand-and-style.md) for source assets. The same CSS serves the staff workspace and the signed-in customer tracker.

## Worked examples

### Staff workspace prototype

**Proposed interaction design.** Open the [department board](../design/staff-workspace.html#board/paint) to work a sample shift at the Bakersfield shop. Four columns show queued, in-progress, held, and completed visits. The last column keeps this shift’s handoffs visible with their destinations. Each card opens the tasks, stage actions, next destination, and history for that repair order. Initials identify the last employee who updated the visit. Any authorized member of the active department can work it.

| Screen | Try it |
| --- | --- |
| [Staff sign-in](../design/staff-workspace.html#login) | Choose **English** or **Español**, then a department preview or a fictional privileged role. Tony can demonstrate both Frame and Bodywork. Maya demonstrates management, release review and either sign-in method. Alex demonstrates phone-only intake. All identifiers and the displayed code are for the demo. |
| Account panel | Select your name at the bottom of the rail, or **Account** on a phone. Change your screen language, review signed-in devices, sign out on this phone, or **Sign out of all devices**. |
| [Vehicle intake](../design/staff-workspace.html#intake) | Use **Fill sample** twice, adding each car to the list. Assign one a workflow and leave the other waiting. Set the customer’s language and open **Read the consent script** to see the script in that language. Edit the list, then check in both vehicles. Each gets a separate order, contact record, language, consent choice, and workflow revision. |
| [Department board](../design/staff-workspace.html#board/paint) | Open a card to start work, check tasks, document a hold, resume, or confirm a handoff. Desktop drag and drop offers the same permitted transitions. On a phone, use the department and stage selectors or switch to the list. |
| [Admin overview](../design/staff-workspace.html#overview) | Inspect workload, filter for holds, overdue work or release reviews, and open an order to act. On RO-2137, try **Pass with minor correction**. RO-2136 shows a completed one. A failed review can be routed to a new department visit. Open **Staff access** to sign an employee out of all devices or disable an account. |

**English and Spanish.** Every label, status, action and system history entry switches with the employee’s language, including department names and task checklists. Job descriptions, hold reasons and notes stay as staff wrote them. The Spanish text is an AI draft awaiting Trends approval ([OP-16](open-questions.md)). It lives in `staff/i18n.js` and `staff/shop-catalog.js`.

The board’s **Team and responsibilities** and the admin overview’s **Shop process and staff** use the [management-supplied teams and activities](shop-departments-and-staff.md). The intake and Office order view show optional job classification. In the QC board, hold a defect and use the demo manager to return the car for a correction. Named roster previews exercise ordinary department work.

**Illustrative data.** The four screens share one in-memory set of fictional repairs. Changes persist when switching demo employees and reset on refresh. Login identifiers, privileges, presets, timings, repair actions and notifications are simulated. The [foundational requirements](foundational-requirements.md) govern production permissions and messaging.

### Staff and customer walkthrough

The [intake-to-pickup walkthrough](../design/style-guide.html#walk-intake) shows both views of one illustrative visit. At [failed release](../design/style-guide.html#walk-failed) the staff record changes while the customer keeps the previous published update and time. Compare [approved release](../design/style-guide.html#walk-ready) with [recorded delivery](../design/style-guide.html#walk-delivered). The timeline in the application must use the server-authorized public projection for the granted order.

| To review | Open the example | Verify against |
| --- | --- | --- |
| Pending, competing and confirmed handoffs | [Paint queue](../design/style-guide.html#queue-active) · [Competing completion](../design/style-guide.html#queue-conflict) | [AT-05](acceptance-criteria.md#at-05) |
| Release review outcomes | [Pass](../design/style-guide.html#review-pass) · [Pass with minor correction](../design/style-guide.html#review-minor) · [Fail](../design/style-guide.html#review-fail) | [AT-06](acceptance-criteria.md#at-06) |
| Signed-in devices | [Devices](../design/style-guide.html#devices) · [Signed out everywhere](../design/style-guide.html#devices-signed-out) | [AT-04](acceptance-criteria.md#at-04) |
| English and Spanish | [Spanish tracker](../design/style-guide.html#lang-tracker) · [Text messages](../design/style-guide.html#lang-texts) · [Consent script](../design/style-guide.html#lang-consent) · [Spanish staff queue](../design/style-guide.html#lang-staff) | [AT-16](acceptance-criteria.md#at-16) |
| Contact entry and recovery | [Rejected phone](../design/style-guide.html#intake-phone-error) · [Worker enrollment](../design/style-guide.html#worker) · [Expired email code](../design/style-guide.html#email-code-expired) | [AT-01](acceptance-criteria.md#at-01) · [AT-04](acceptance-criteria.md#at-04) · [AT-09](acceptance-criteria.md#at-09) |
| Visit-specific photo visibility | [Production employee](../design/style-guide.html#photos-staff) · [Restricted jacket](../design/style-guide.html#photos-jacket) · [Customer](../design/style-guide.html#photos-customer) · [Video not accepted](../design/style-guide.html#photos-video) | [AT-07](acceptance-criteria.md#at-07) · [AT-13](acceptance-criteria.md#at-13) |
| Elapsed, shop, hold and overdue time | [Manager timing example](../design/style-guide.html#manager-timing) | [AT-08](acceptance-criteria.md#at-08) |
| Semantic colors and phone layout | [Controls and tokens](../design/style-guide.html#control-roles) · [Annotated form](../design/style-guide.html#phone-layout) | [AT-15](acceptance-criteria.md#at-15) |

For a submitted queue action, announce the pending state and prevent a second submission while awaiting the result. After the response, give focus to the confirmation or recovery instruction when the initiating control disappears. A lost acknowledgement calls for refreshing the current stage. The server enforces one transition per stage occurrence.

## Integration

Import [globals.css](../../src/styles/globals.css) once from the future Next.js root layout and put `trends-ui` on the document body. It imports the [tokens](../../src/styles/tokens.css) and [components](../../src/styles/components.css), registers local fonts, and defines focus, keyboard skip navigation, and reduced-motion behavior. Static pages can link the same stylesheet directly. The visual guide opens from disk.

```tsx
// src/app/layout.tsx
import "../styles/globals.css";
import type { ReactNode } from "react";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="trends-ui">
        <a className="tr-skip" href="#main">Skip to content</a>
        <main className="tr-container" id="main" tabIndex={-1}>{children}</main>
      </body>
    </html>
  );
}
```

The project serves the mark at `/brand/trends-logo.svg`. Font paths resolve relative to the CSS source and can be emitted by the app bundler. Include font notices with deployed assets. The visual guide's own CSS only arranges its specimens.

## Component contract

| Component | Classes and semantics | Rules |
| --- | --- | --- |
| Masthead and navigation | `.tr-masthead`, `.tr-masthead__inner`, `.tr-brand`, `.tr-brand__name`, `.tr-nav` | Use a real home link and labeled navigation. Put `aria-current="page"` on the active destination. |
| Layout and panels | `.tr-container`, `.tr-stack`, `.tr-cluster`, `.tr-panel`, `.tr-actions` | Maintain source reading order when columns collapse. Give a panel a heading when it groups a task. |
| Actions | `.tr-button`, `.tr-button--primary` | Use buttons for operations, links for navigation. Use a primary action per task. During submission preserve its width, disable duplicate interaction, change the label to the action in progress, and set `aria-busy`. |
| Text, select, and multiline controls | `.tr-field`, `.tr-label`, `.tr-qualifier`, `.tr-control`, `.tr-hint`, `.tr-error` | Associate an explicit label and use native control types. Show required or optional in text, and apply native `required` to required fields. Error text names the field and correction. Connect it with `aria-invalid` and `aria-describedby`. |
| Sign-in method | `.tr-methods` on a fieldset | Use a legend and native phone/email radios. Submit one active identifier. The alternate input is hidden and disabled so it cannot block validation or be submitted accidentally. |
| Status | `.tr-status` with `data-tone="current"`, `"complete"`, `"attention"`, or `"error"` | Default denotes queued/upcoming. Always write the status in words. Warning is used for a hold or an action requested. Error is used for an unsuccessful operation. |
| Notice | `.tr-notice` with optional `data-tone` of `attention`, `error`, or `complete` | Offer a specific next action. Use `role="status"` for a new routine result and reserve assertive announcements for urgent failures. Persistent field errors stay beside their fields. |
| Staff queue | `.tr-queue`, `.tr-queue__item` | Show the order reference, department and written stage. Use a link to navigate to a repair page or a named button to open its detail dialog in place. Check permissions before presenting stage actions. |
| Customer progress | `ol.tr-timeline`, completed items with `data-state="complete"`, current item with `aria-current="step"` | Use one current published milestone when applicable, and distinguish completed/current/upcoming with text and markers. Build the list from authorized public data. |

## Reusable identity fields

The [React field groups](../../src/components/identity-fields.tsx) render labels, browser input types, validation associations, and sign-in method selection. Supply a unique `idPrefix` for each form. The parent owns submission, field errors, pending state, verification, and the final status message.

| Flow | Must supply | May supply | Server result |
| --- | --- | --- | --- |
| Customer intake | VIN, customer name, phone | Email | Save the order with a blank or omitted email. Contact data does not grant portal access. |
| Worker signup | Phone within a manager-authorized enrollment | Email | Activate only the authorization and department assignments granted by management. |
| Customer or worker sign-in | One chosen method and its verified identifier | The other method is unnecessary | Authenticate the same account. Existing repair grants and staff capabilities govern the session. |

```tsx
import { ContactFields } from "../components/identity-fields";

export function WorkerEnrollment({ enroll }: { enroll: (data: FormData) => Promise<void> }) {
  return (
    <form action={enroll} className="tr-stack">
      <ContactFields idPrefix="worker" />
      <button className="tr-button tr-button--primary" type="submit">Complete enrollment</button>
    </form>
  );
}
```

Use `<ContactFields idPrefix="intake" />` after VIN and customer name in the intake form. Use `<SignInFields idPrefix="signin" />` in either account's sign-in form. The phone field catches an empty value or an email entered in its place. The application validates the complete dialing format on the server.

Input values can be restored with the `values` prop, and a server can return `errors.phone` or `errors.email` for inline display. A failed submit should focus an error summary or the first invalid input. Preserve the user's other values. A contact captured today becomes a sign-in method only after it is verified and bound to that account. The [API reference](data-and-api.md#contact-fields-and-sign-in) defines the server-side checks.

## Interaction and release checks

- Test keyboard entry, visible focus, controls at 320px width, long labels, and reflow at 200% zoom. Keep text legible in forced colors and honor reduced-motion preferences. The accessibility target is [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/).
- Distinguish loading, empty, and error states. An empty queue can say “No repairs assigned to Paint.” A failed load should keep the current context and offer a retry. A pending handoff remains pending until the server confirms its stage occurrence.
- Use native disabled controls while a request is pending, and readonly controls for selectable fixed values. Field errors, holds, and readiness all need a written label. Test all three contact forms with the cases in [AT-01](acceptance-criteria.md#at-01), [AT-04](acceptance-criteria.md#at-04), and [AT-09](acceptance-criteria.md#at-09).
- Take every label, status, button, error and notice from the English and Spanish translation catalogs. Never hard-code interface text in a component. Check each screen in Spanish at 320px, since Spanish text often runs 20–30% longer. The bundled Latin font files cover Spanish accented letters, ñ, ¿ and ¡. Set the page's `lang` attribute to the active language. [FR-16](foundational-requirements.md#fr-16) · [AT-16](acceptance-criteria.md#at-16)
