# Trends brand and visual style

**Approved design source.** Trends’ public site and its private repair platform share one identity. The finished website defines the appearance of the staff workspace, customer tracker and HTML guide. Its **Coachbuilt After Dark** identity pairs a Midnight canvas with Carbon panels, Warm Bone type and Racing Red actions. [Finished website](https://trendsautocollision.com/) · [Live FAQ panels](https://trendsautocollision.com/#faq) The two projects build and deploy independently.

Open the [visual style guide](../design/style-guide.html) to inspect or download the assets, compare the type and colors, and use the form specimens. The [component reference](ui-components.md) explains how to use the same CSS in the application.

## Source and assets

The source snapshot used on 2026-12-01 is `1042766bd9876ca258517cc9e03f3e83e63172fa`. The reference checkout is `D:\Projects\trends-frontend`. Use `src/components/marketing-site/marketing-shell.tsx` for fonts and `src/components/marketing-home/marketing-home.module.css` for the header lockup, buttons, FAQ headings, panel surfaces and rules.

| Asset in this project | Source | Application use |
| --- | --- | --- |
| [Trends SVG mark](../../public/brand/trends-logo.svg) | `public/brand/trends-logo.svg` | Use the full vertical mark in the app header and sign-in identity. Preserve the 295.3 × 500 viewBox and original fills. The source header displays it about 26px wide and 43px high alongside the shop name. |
| [Dimensional poster](../../public/brand/trends-logo-poster.webp) | `public/images/brand/trends-logo-poster.webp` | The original transparent 1200 × 1200 brand rendering for identity presentations. The SVG is the compact operational mark. |
| [Barlow Condensed Bold](../../src/styles/fonts/barlow-condensed-bold-latin.woff2) | Marketing build, Latin, 700 | Shop name and short display headings. [Font license](../../public/brand/licenses/OFL-barlowcondensed.txt) |
| [Barlow Condensed ExtraBold](../../src/styles/fonts/barlow-condensed-extrabold-latin.woff2) | Marketing build, Latin, 800 | Section headings follow the live FAQ. [Font license](../../public/brand/licenses/OFL-barlowcondensed.txt) |
| [Shop cover photograph](../design/images/shop-front.webp) | Still from `public/videos/location-drone-hero.webm` at 4 seconds | Locally served cover image. |
| [Manrope](../../src/styles/fonts/manrope-latin.woff2) | Marketing build, Latin variable | Body, navigation, labels, buttons, statuses, notices, and all instructional copy. [Font license](../../public/brand/licenses/OFL-manrope.txt) |
| [DM Mono Regular](../../src/styles/fonts/dm-mono-regular-latin.woff2) | Marketing build, Latin, 400 | Short repair references, timestamps, and technical metadata. [Font license](../../public/brand/licenses/OFL-dmmono.txt) |

The local fonts, SVG and emblem poster are byte-for-byte copies of the corresponding marketing assets. Keep font notices with the distributed files. Use the mark at its natural proportions, give the lockup breathing room, and preserve its own contrast. With visible “Trends Collision Center” text inside the same link, use empty image alt text. Give a standalone linked mark an accessible destination name.

## Color roles

| Color | Value | Where it belongs |
| --- | --- | --- |
| Midnight | `#09090A` | Page canvas, masthead and inner focus ring |
| Oxblood | `#541118` | Brand accent |
| Racing Red | `#C81D2B` | Primary action. Use `#DF2C3A` on hover with white lettering |
| Champagne Metal | `#C7AD7B` | Dark-surface detail and outer focus ring |
| Carbon / Raised | `#121011` / `#191416` | Panels and form controls. FAQ panel borders use `#2B2523`. |
| Warm Bone / Muted | `#F2EEE6` / `#AAA198` | Primary and supporting text on dark surfaces. |
| Current milestone | `#ED4B59` | Brighter red marker from the live FAQ’s active accent. Pair with the written current state. |
| Success / Warning / Error / Information | `#81C9A5` / `#E2B769` / `#FF929A` / `#9EBFD2` | Dark-surface status colors. Pair each with a label and a distinct marker or border. |

The primary button’s `#FFF9F1` text on Racing Red measures 5.47:1. Warm Bone and Muted text on Carbon measure 16.38:1 and 7.46:1 respectively. Champagne on Midnight measures 9.19:1. Source values and semantic aliases live in the [tokens](../../src/styles/tokens.css).

## Composing a screen

- Use a compact Midnight masthead with the original mark and a visible shop name. Use the website’s compact shop name and Champagne tagline. Put forms, queue rows, repair profiles and public milestones on Carbon panels. A person arriving from a text should immediately recognize Trends and see the task they came to complete.
- Set body copy and form entries in Manrope at 1rem. Use uppercase Barlow Condensed 800 for section titles and 700 for panel headings. Use compact uppercase Manrope for actions and DM Mono for identifiers. Keep customer explanations in sentence case. Use the editorial type and dimensional treatments on marketing or brand presentations.
- Build from the 4px spacing scale. Start with a single column, keep form instructions within approximately 45–70 characters per line, and let actions wrap. Use 4px corners for fields, buttons and panels. Keep the Champagne focus treatment visible on dark controls. Primary controls have a 48px minimum height at default zoom.
- Give operational photography its own repair context and caption when needed. Render only authorized gallery assets. Keep decorative motion and WebGL out of queues, sign-in, intake, and the tracker. Physical jacket images retain their document access rules in the gallery.
- Write the next action in shop language. Staff see **Complete Paint** or **Record release review**. Customers see approved milestones such as **Refinishing**, a plain-language explanation, and any action they need to take. Show **Ready for pickup** only after a passing release review. Label internal blockers and customer notices separately.

## Maintaining parity

Keep brand primitives in the token file, use semantic roles in component styles, and document any platform-specific adaptation here. When the approved frontend changes, compare the named source files, verify the asset bytes and font notices, then review the guide at desktop and phone widths. Record accepted changes in the [changelog](changelog.md). Local assets, font URLs, CSS, and private sessions belong to this application's deployment. [FR-15](foundational-requirements.md#fr-15) · [AT-15](acceptance-criteria.md#at-15)
