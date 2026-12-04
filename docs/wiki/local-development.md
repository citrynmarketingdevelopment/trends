# Local development and staging

Use Node 24 and pnpm 10.33.2. Run commands from the repository root. The checked-in settings example contains development credentials for a disposable database. The application reads `.env` and Git ignores the populated file.

## First setup

1. Copy `.env.example` to `.env` (`Copy-Item .env.example .env` in PowerShell or `cp .env.example .env` in a POSIX shell). `DATABASE_URL` is the web connection. `DIRECT_DATABASE_URL` is the migration connection. The disposable local setup also uses it for the worker. On the server, `WORKER_DATABASE_URL` supplies a separate direct login. Keep local URLs consistent with the Docker user, password, port and database. `APP_ORIGIN` is the exact browser origin.
2. Start PostgreSQL and install the locked dependencies.

```sh
docker compose up -d --wait db
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm trial:codes
```

3. Start the application with `pnpm dev` in one terminal and `pnpm worker` in another. Open the origin in your settings. In two independent browser profiles, sign in as Ava and Sam with the terminal-issued codes. Both work Paint. Sam and Luz receive Detail assignments. Luz opens the Spanish queue. Codes expire in 30 minutes and are consumed on first use. `pnpm trial:codes` issues fresh ones. Seeding again preserves completed work.
4. Open RO-2142 on both Paint screens and expand **Hand off** before confirming on either. One confirmation sends the vehicle to Detail. The other sees the current queue and a conflict. A worker publishes one in-app notice per eligible recipient. Signing out revokes the database session.

## Try manager enrollment and intake

1. Run `pnpm trial:codes` in the staged checkout. Choose **Demo staff access** and sign in as Mara Diaz, the synthetic manager. Use **Enroll staff** to enter a fictional employee name and phone, select departments and optionally grant **Can check in vehicles**. Under **Optional details**, choose the employee’s language. Select **Approve enrollment** to save the employee and the manager’s approval together.
2. Open a second browser profile and complete the new employee’s phone and password setup below. Employees with intake permission see **Check in a vehicle** or **Registrar un vehículo**. Enter a synthetic 17-character VIN, customer name and phone. The confirmation gives the repair order number. The order waits for workflow assignment.
3. Try the same VIN again. Only a manager with duplicate-review permission can approve another open order by recording a reason.

## Try route presets and assignment

After migrating and running `pnpm db:seed`, sign in as Mara Diaz. Check in a synthetic vehicle, then open **Vehicle routes / Rutas de vehículos** from the queue. Choose **Create preset / Crear plantilla**, enter a name, select the departments in order and publish. A department can appear more than once. Open the waiting RO, select the preset, review the ordered preview and assign it. Find the saved version under **Assigned routes / Rutas asignadas**.

Once a preset exists, **Assign route / Asignar ruta** on the check-in receipt opens that vehicle directly. On staging with separate runtime logins, set `WEB_DATABASE_ROLE` and `WORKER_DATABASE_ROLE` in the migration owner's settings before running `pnpm db:migrate`. These are the login names used by the running web app and worker.

Select the preset by name to edit and publish its next version. A second waiting RO now previews that version. Check the first RO's saved route and the floor employee's queue in a separate session. Run `pnpm test:e2e tests/e2e/route-presets.spec.ts` for the bilingual walkthrough. The staging seed grants Mara the separate `canManageRoutes` capability. Production grants await the shop roster under OP-02.

## Test intake consent

Start the web app, worker and `node tests/support/sign-in-simulator.mjs` from the same local staging checkout. Set `SIGN_IN_SIMULATED=1`, a loopback `APP_ORIGIN` and a private `TRACKER_INVITE_KEY` of at least 32 random bytes on the worker. Use the example key only for disposable fixtures.

Run `pnpm test:e2e tests/e2e/intake-consent.spec.ts`. Each language checks three repairs sharing one synthetic phone. Inspect the intake receipt for the decision, respondent, signed-in collector and script. Only the yes creates a job and a simulated SMS in `.runtime/tracker-inbox/<orderId>.json`. The seven-day link confirms the invitation in the recipient’s language. Customer sign-in and claim redemption are scheduled separately. Keep the inbox private.

## Test staff codes

Start the web app, worker and `node tests/support/sign-in-simulator.mjs` from the same checkout. Local settings need `SIGN_IN_SIMULATED=1`, a loopback `APP_ORIGIN` and `SIGN_IN_CODE_KEY` of at least 32 bytes. The settings example supplies a disposable test key. The simulator listens on 127.0.0.1:43317 and accepts fictional North American numbers with 555-0100 through 555-0199 and addresses at `example.test`.

1. Open the sign-in page and choose **Set up my account**. For Spanish, choose **Español** before starting. Enter the phone approved by the manager. Existing enrollees without passwords use the same steps.
2. Read the simulated text from the staging directory’s private `.runtime/sign-in-inbox/` and enter its six digits in the same browser. Choose a password of 15–128 characters to start the first session.
3. Sign out. Enter the phone number and password on the main sign-in screen. The queue uses the employee’s saved language.

Activation expires ten minutes after the text is requested. Each account can request one text per minute and up to five per ten minutes. Each code allows five guesses. Five failed password attempts trigger a 15-minute limit measured from the first attempt in the window. To recover an activated account, sign out, choose **Forgot password?** or **¿Olvidaste tu contraseña?**, and request a text on the verified number. Enter the code from the simulated inbox and choose a new password. Recovery shares the activation send limits, so wait a minute after a recent text. A successful reset signs out earlier sessions.

**Lost phone.** A signed-in enrollment manager opens **Lost phone recovery**, selects the employee, enters an unused replacement number and confirms that they checked the employee’s identity and number in person. Approval signs out all old sessions immediately. On the new device, the employee chooses **Forgot password?**, enters the approved new number, verifies the text and sets a new password. Their existing queue and permissions carry over. In staging, read the text in the simulator inbox. Approval lasts 30 minutes and each code lasts up to ten minutes within that window. If approval expires or the number was entered incorrectly, the manager can issue another approval. The old phone stays blocked.

The web app and worker use the same Signal House `POST /message/sms` request in staging and production. In simulated mode it goes only to the loopback inbox. Run `pnpm test:e2e tests/e2e/staff-sign-in.spec.ts tests/e2e/password-reset.spec.ts tests/e2e/lost-phone.spec.ts tests/e2e/intake-consent.spec.ts` for both languages. Tests compare the message text and recipient. A code issued by the previous provider needs a fresh request after cutover. Existing passwords and verified sessions carry forward.

For controlled live checks, use a registered sender, approved English and Spanish copy and an HTTPS app origin. Set `SIGNAL_HOUSE_API_KEY` (service-user token) and `SIGNAL_HOUSE_FROM` (registered international number) on both the web app and worker. The web app also needs a private `SIGN_IN_CODE_KEY` and the worker a private `TRACKER_INVITE_KEY`. Keep the local simulator enabled throughout ordinary staging tests. The live adapter records the Signal House message ID on acceptance. Confirm handset arrival separately. [Signal House quickstart](https://app2.signalhouse.io/docs/getting-started) · [SMS request and receipt](https://app2.signalhouse.io/docs/messages)

## Try returning customer sign-in

In a simulated local environment, run `pnpm db:seed` and open `/tracker`. The synthetic returning customer has two verified sign-in methods, `+16615550168` and `tracker@example.test`. Choose either, read the six-digit code in `.runtime/sign-in-inbox/` and enter it on the same browser. Both methods open the same account. The staging account starts with no linked repairs.

The staging defaults are a ten-minute code, five guesses per code, one send per minute per channel and five sends per ten minutes across the account. A new code supersedes the previous code for that channel. The customer session expires in 24 hours. Staff sessions follow their existing policy. Run `pnpm test:e2e tests/e2e/customer-sign-in.spec.ts` for both channels and both languages. First-time registration, desk-assisted claim verification and granting access to an individual repair belong to Phase 4.

## Test verification email

The email adapter follows `src/features/contact/mail.ts` in `trends-frontend`. Set `SMTP_API` and `SMTP_CHANNEL` in the web service’s server-side settings for live delivery. The sender is `contactforms@citryn.com`. Each request addresses only the person receiving the code. The adapter returns the message ID that SMTP.com supplies on acceptance. Verify mailbox arrival separately during the controlled live check.

With the local simulator running and `SIGN_IN_SIMULATED=1`, run `pnpm test:e2e tests/e2e/email-delivery.spec.ts`. The English and Spanish checks compare the subject, code and receipt against the private test inbox. These checks exercise the email adapter directly. Staff activation and recovery continue to use text messages.

## Run tests

```sh
pnpm check
pnpm exec playwright install chromium
pnpm test:e2e
```

`pnpm check` runs the production build, typecheck, Vitest unit suite and PostgreSQL integration suite. Use an idle build directory and a migrated local or staging database. For a focused change, run `pnpm test` for unit rules or `pnpm test:integration` for database behavior. The latter includes two shops with RO-2142 and verifies that trial code issuance and redemption are disabled when the environment is production, missing or unrecognized.

Playwright needs the app at `APP_ORIGIN` and the worker running. To reproduce CI, start the app built by `pnpm check` with `pnpm start` on that origin before running `pnpm test:e2e`. The tests create synthetic shops and remove their own records. The browser race writes `test-results/<test-name>/handoff-proof.json` with the observed phone outcomes, winning employee, version, visit states, event count and actual recipients. CI includes the tested Git revision and retains that JSON for 14 days.

The GitHub Actions workflow repeats setup, validates the server Compose and Caddy configuration, and runs all three test suites against a clean database when the repository is pushed. [Verification workflow](../../.github/workflows/verify.yml)

Run `pnpm audit --audit-level high` with registry access to reproduce the CI dependency check. It includes development tools used to build and migrate the app. Prisma 7.10.1 pins `effect` 3.20.0. The project overrides that one dependency to 3.22.1. Review the override at the next Prisma upgrade. [Maintainer advisory](https://github.com/Effect-TS/effect/security/advisories/GHSA-7589-6fvf-x4pw)

## Rehearse the release locally

### Rehearse a populated database upgrade

Run `pnpm db:generate` and `pnpm test:migration` on a local PostgreSQL 16 cluster using a disposable-cluster administrator who can create databases and roles. CI repeats this exercise. The test installs the first committed schema, records it in Prisma, inserts five old-format repairs, then runs the real Prisma and Graphile migrations and runtime grants. The five fixtures cover unrouted, in progress, queued after handoff, held and awaiting final release. Legacy VINs remain unknown until collected.

For an existing **synthetic Phase 1** staging database, set `APP_ENV=staging` and `DIRECT_DATABASE_URL` to its local URL. Put PostgreSQL 16 client tools on PATH or set `PG_BIN` to their directory. Run `pnpm test:migration --from-staging`. The test dumps and restores staging into a new database, adds the five cases, and inventories every vehicle. It compares full visit and audit rows including IDs, department, timestamps, actor and command receipts. Only after comparison does a web login complete a handoff and a worker login deliver the notice. The rehearsal cleans up its database, logins and dump.

**Server roles.** Provision distinct unprivileged LOGIN roles for web and worker, with no role memberships, object ownership or database/schema creation rights. Set `WEB_DATABASE_ROLE` and `WORKER_DATABASE_ROLE` to those names. Set `DATABASE_URL` to the web login, `WORKER_DATABASE_URL` to the worker’s direct login and `DIRECT_DATABASE_URL` to the migration owner. The migration service applies the runtime grants after Graphile installs its schema. Each server process receives its own connection settings. Recheck the Graphile table grants when changing its version. [Runtime grants](../../scripts/runtime-grants.sql)

### Start local staging

Use a separate `.env` and database for the staging checkout. Set `APP_ENV=staging`, point both database URLs at the isolated database, and use `APP_ORIGIN=http://127.0.0.1:3218`. For Docker, give this checkout a separate Compose project name and an available `POSTGRES_PORT`. The verified Windows staging instance uses native PostgreSQL 16 on port 55432. A developer running Docker alongside it can choose 55433 and adjust both URLs.

Run the setup commands, then `pnpm build`, `pnpm start --hostname 127.0.0.1 --port 3218` and `pnpm worker`. Check `/api/health` and run `pnpm test:e2e` against that origin. Keep trial codes in an operator’s terminal or a user-private local file. They are enabled only in local and staging environments.

**Windows exFAT checkout.** Next.js needs filesystem links for its build. Keep editing the original checkout. After saving changes, run the following in PowerShell to create a new source snapshot under the user’s temporary directory on NTFS. It copies uncommitted source and local settings and leaves database files in place.

```powershell
$stagePath = & ./scripts/prepare-windows-staging.ps1
Set-Location -LiteralPath $stagePath
pnpm install --frozen-lockfile
pnpm db:generate
```

Run the build, migration, worker and tests from that snapshot. The original checkout records its location in `.runtime/staging-path.txt`. Use a new snapshot for a new release.

The Phase 2 Windows staging snapshot has separate, operator-local runtime settings. From that snapshot, start the web process with `node --env-file=.runtime/web.env node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3218` and the worker with `node --env-file=.runtime/worker.env --import tsx src/worker/main.ts`. Use the checkout’s administrative settings for seeding, tests and migrations. Keep these settings and database backups outside Git.

**Restart this milestone after a Windows reboot.** From the original checkout, start the existing staging cluster with the commands below. Then open two terminals in the recorded staging directory and use the per-process commands above. From that directory, `pnpm trial:codes` issues fresh codes for enabled staff in the demo shop.

```powershell
$pgBin = 'C:/Program Files/PostgreSQL/16/bin'
& "$pgBin/pg_isready.exe" -h 127.0.0.1 -p 55432
if ($LASTEXITCODE -ne 0) {
    & "$pgBin/pg_ctl.exe" -D .runtime/postgres -l .runtime/postgres.log -o '-p 55432 -h 127.0.0.1' -w start
}
Get-Content .runtime/staging-path.txt
```

## Server deployment in Phase 7

Set `APP_ENV=production`, `APP_ORIGIN=https://app.trendsautocollision.com` and `APP_HOST=app.trendsautocollision.com` in the server-only settings. Point the database URLs to the appropriate pooled and direct Managed PostgreSQL endpoints with CA-verified TLS. Keep provider credentials there when their phases are implemented. Set `APP_IMAGE` to a release-specific tag. Build once with `docker compose -f compose.server.yaml build web`, then run `docker compose -f compose.server.yaml up -d --no-build`. The migration job completes before the web and worker start. Caddy exposes the web service over HTTPS and stores certificates in its named volume. Inspect service status and the health endpoint before opening access. [Production gates](build-plan.md#environments-and-launch-gates) · [Deployment and recovery](production-operations.md)
