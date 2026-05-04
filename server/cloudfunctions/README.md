# Cloud Functions Baseline

M0 starts with fake adapters and sandbox-only flows. Real asset writes, payment
delivery, and cloud database mutations must not be enabled until their adapter,
repository, idempotency, and audit tests exist.

Planned first functions:

- `forge`: enter/choice/complete fake loop for the 5-minute prototype.
- `pay`: sandbox create-order, fake callback, idempotent fake delivery.
- `config`: read current config version and validated config payload.

Current implementation:

- `dungeon/index.ts` exposes the current real deployable cloud function entry
  and writes session, daily-limit, and asset state through cloud database paths.
- Other feature directories currently provide in-memory fake cloud functions for
  Node tests and smoke flows. They remain under `client/src/dev-api` when used by
  client-side development code and must not be imported by production client API
  adapters.
