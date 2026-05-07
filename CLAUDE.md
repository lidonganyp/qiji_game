# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

《玄铁战纪》(`xuantie-zhanji-m0-baseline`) — WeChat mini-game built on Cocos Creator 3.8.7 + `oops-game-kit`, with TypeScript shared domain, WeChat cloud-function server, and extensive Node-side smoke/stage gates. Authoritative design docs live under `docs/` (entry point `docs/00-项目总纲.md`); reproducible baselines are locked in `VERSION-LOCK.md`.

`agent.md` also contains hard-won operational notes (Cocos preview, WeChat build, IBL/SystemJS pitfalls). **Read `agent.md` before touching the Cocos client or build pipeline.**

## Commands

All scripts run from repo root with `npm run ...`.

### Fast inner loop
- `npm run typecheck` — `tsc --noEmit` over shared/tools/tests/client/src.
- `npm run test` — Vitest for `tests/**/*.test.ts` (Node-side shared-domain & cloudfunction tests). Run a single file: `npx vitest run tests/forge.test.ts`. Focus a test name: `npx vitest run tests/forge.test.ts -t "substring"`.
- `npm run lint` / `npm run lint:strict` (zero warnings) / `npm run lint:fix`.
- `npm run format` / `npm run format:check`.

### Gates (run these before claiming a change is done)
- `npm run domain:purity` — enforces `shared/domain/**` has no Cocos/`wx`/`localStorage`/`Math.random`/`Date.now` imports (see `tools/check-domain-purity.ts`).
- `npm run config:validate` — AJV-validates `config-data/json/**` against `config-schemas/core-config.schema.json`.
- `npm run m0:forge`, `npm run mvp:payment|share|snapshot|equipment|refine`, `npm run uat:smoke`, `npm run economy:sim` — Node smoke drivers for the corresponding shared-domain flows.
- `npm run stage:m0` / `npm run stage:mvp` — milestone gate checks (file presence, panel wiring, build artefact sizes).
- `npm run client:cocos` — validates `client/package.json` is `oops-game-kit@3.6.3` with `creator.version=3.8.7`.
- `npm run client:ui` — checks Cocos scene/panel/asset wiring for the M0 forge runtime panel.
- `npm run license:check`, `npm run completion:check`, `npm run ui:parity`.

### Builds
- `npm run build:shared` — esbuild bundles `shared/domain/index.ts` → `dist/shared/domain.bundle(.min).mjs`.
- `npm run build:client` — bundles `client/src/game/GameManager.ts`; **enforces** the bundle cannot import `server/cloudfunctions/**`, and `client/src/api/**` cannot import server fakes (only `localForgeAdapter.ts` is whitelisted under dev-api). See `tools/build-client.mjs`.
- `npm run build:server` — bundles cloud function entries.
- `npm run build` — all three.

### Aggregate
- `npm run verify` — typecheck + domain purity + license + vitest + config validate + all mvp/m0/uat/economy smokes + client:cocos + client:ui + Playwright e2e.
- `npm run release` — verify → stage:m0 → stage:mvp → build → completion:check → `deploy:cloudfunctions`. **Do not run unless explicitly asked; it uploads cloud functions.**

### E2E
- `npm run test:e2e` — Playwright against `client/build/web-desktop-debug` served by `tools/serve-static.mjs` on port 4173 (mobile-chromium / Pixel 7 viewport). Requires the desktop build to already exist.

### Git hooks
- `pre-commit`: `lint-staged` (eslint --fix + prettier on `*.ts`).
- `commit-msg`: commitlint `@commitlint/config-conventional`; allowed types: feat/fix/docs/style/refactor/perf/test/build/ci/chore/revert; subject ≤ 100 chars.

## Architecture

### Layered boundaries (strictly enforced)

```
shared/domain/**    pure TS logic — NO cocos/wx/localStorage/Math.random/Date.now (domain:purity gate)
shared/types/**     shared type contracts (*.types.ts)
server/cloudfunctions/<feature>/index.ts   WeChat cloud functions (dungeon is real-deployable; others are fake/in-memory)
server/runtime/**   in-memory asset store, analytics collector, cloud dispatch shim used by Node tests
client/src/api/**   production-safe client adapters — MUST NOT import server/cloudfunctions/**
client/src/dev-api/**   development/Node-test adapters; wrap server fake cloudfunctions
client/src/store/**     ViewModels (e.g. forgePrototypeVm.ts) consumed by Cocos scripts
client/src/game/**      GameManager/GameRuntime bootstrap bundled by build:client
client/assets/**        Cocos Creator project (scenes, prefabs, scripts, meta) — validated by Cocos, not Node tsc
```

The `shared/domain → server/cloudfunctions` direction is allowed. The reverse (`shared` importing from `server` or `client`) is not. The `build:client` step fails the build if a production adapter reaches into `server/cloudfunctions`. Respect these boundaries when adding features.

### Cloud functions

Each feature under `server/cloudfunctions/<name>/index.ts` exposes the server-side flow for one system (forge, equipment, refine, payment, share, snapshot, dungeon, social, trade, leaderboard, vip, pet, mount, wing, qi, element, class, skill, school, rebirth, daily, achieve, mail, boss, retention). At current baseline only `dungeon` writes real cloud DB state; the rest back the Node smoke tests and client dev-api adapters. Do not wire a cloud function into production without idempotency, audit, and repository tests.

### Cocos client (`client/`)

- Imported `oops-game-kit@3.6.3` template, locked to Creator 3.8.7; editor extensions live in `client/extensions/` (`oops-plugin-framework`, `oops-plugin-hot-update`, excel-to-json). They are excluded from root `tsc` and eslint.
- Business scripts under `client/assets/script` must go through `client/assets/script/oops/OopsBridge.ts` to reach `db://oops-framework/...`. Do not reach sideways into Creator extension private paths; see `agent.md` for the WeChat-build `[null]` component hazard this avoids.
- Root TS baseline only typechecks `client/src/**`; `client/assets/**` is validated by Cocos itself plus `npm run client:ui` / `npm run client:cocos`.

### Config publishing

`config-data/json/**` is validated against `config-schemas/core-config.schema.json` via `tools/config-pub/validate.ts`. Config changes should bump versions and pass `npm run config:validate`.

### Tests

- `tests/**/*.test.ts` — Vitest, Node-only, covers shared domain + cloudfunctions + viewmodels.
- `tests/e2e/*.spec.ts` — Playwright over built web-desktop artefact.
- `airtest/` — Python Airtest suite for the running Cocos client (separate env, excluded from root tsc/eslint).

## Conventions

- TypeScript: `strict`, `NodeNext` modules, ES2022. eslint enforces `consistent-type-imports` (inline type imports), `prefer-const`, `no-var`, warns on `any`/`!`/unused/`console` (allow warn+error).
- Prettier: 2-space, double quotes, `printWidth=100`, trailing commas, LF endings. Run `npm run format` before committing non-trivial changes.
- Conventional commits, ≤100-char subject.
- Path case: the project root is `D:\code\qiji` (lowercase `code`). **Never open the project as `D:\CODE\qiji`** — mixed case breaks Cocos import maps and scene caches (see `agent.md`).

## Platform notes (Windows)

- Shell is Git Bash (Unix syntax). Prefer `rg` over `grep` for searches; mind UTF-8 when reading Chinese docs.
- After a change, at minimum run the targeted gate(s) plus `npm run typecheck`. When touching client/Cocos, also run `npm run client:cocos` and the relevant stage script. Record which commands were run in the final reply (format suggested by `agent.md`).
