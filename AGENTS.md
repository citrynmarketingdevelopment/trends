# Working in Trends

These rules apply to Codex, Claude and human contributors.

- Read the [build plan](docs/wiki/build-plan.md) for phase scope and the [foundation](docs/wiki/foundational-requirements.md) for business rules. Keep the interactive mockups in `docs/design/` independent of the running application.
- Use TypeScript and pnpm. Put pages, Server Actions and provider route handlers in `src/app/`, shared commands under `src/server/commands/`, session/database access in `src/server/`, and Graphile tasks in `src/worker/`. Use `src/i18n/` for both English and Spanish text.
- Use kebab-case filenames, camelCase functions, PascalCase components and Prisma models, and explicit names such as `orderId`, `visitId` and `expectedVersion`. A visit ID identifies one occurrence even when a department repeats.
- Derive the actor from verified server context. Check shop, active account, membership, occurrence and version in the command. Commit the state change, individual audit receipt, recipient intents and job together. Run delivery after commit.
- Commit reviewed migrations and the pnpm lockfile. Keep credentials in environment settings. Use synthetic data and distinct sessions in tests.
- Cover pure rules in `tests/unit/`, transactions and races against real PostgreSQL in `tests/integration/`, and staff-facing flows in `tests/e2e/`. Run the relevant tests, typecheck and production build. Each changed product rule also updates its FR, acceptance scenario and build-plan status when applicable.
