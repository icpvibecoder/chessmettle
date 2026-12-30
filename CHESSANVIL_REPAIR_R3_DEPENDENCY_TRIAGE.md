# ChessAnvil Repair R3 — critical/high dependency triage

Date: 2026-10-06

This triage starts from the independent Phase 1 audit evidence and the current cumulative R2-derived source. It distinguishes **removed paths**, **upgrade-required packages**, and **temporarily accepted build-only residuals**. It does not claim the lockfile is remediated until the UserLAnd refresh script runs with registry access and the full release gates pass.

## Removed unused dependency paths

The current application source had no imports of the following direct packages, so R3 removes them rather than carrying vulnerable transitive trees that provide no product value:

- `react-use` — removes the audited `js-cookie@2.2.1` path.
- `react-quill-new` — removes the audited runtime `lodash-es@4.17.23` / Quill path.
- `recharts` plus the unused `components/ui/chart.tsx` wrapper — removes the audited `lodash@4.17.23` chart path.
- root `sharp` — unused by source/build scripts and removed rather than upgrading a dead native dependency.

The package manifests and workspace build allowlist no longer declare these packages. The lockfile importer blocks were removed without inventing new package hashes. Orphan lock snapshots, if any, are pruned only by a real `pnpm install/update` with registry access.

## Upgrade-required findings

| Package in audited lock | Severity | R3 decision |
|---|---|---|
| `seroval@1.5.1` | Critical | **Upgrade required.** The maintainer states the affected range is before 1.5.3 and that 1.5.3 fixes the deserialization issue. Current ChessAnvil is a browser SPA rather than a TanStack Start server accepting Seroval payloads, so the audit did not demonstrate the high-impact downstream server path here; nevertheless a critical runtime dependency is not accepted for production. Refresh transitive resolution to `>=1.5.3`, then rerun all gates. |
| `vitest@3.1.4` | Critical | **Upgrade required.** The specific audit finding is fixed in 3.2.6, but later 2026 advisories affect additional Vitest/Browser Mode versions. R3's refresh target is `4.1.11` or a newer Caffeine-compatible stable release, followed by the complete official suite. ChessAnvil uses `vitest run --environment jsdom`, not a network-exposed Vitest UI/Browser Mode server, so the audited exploit conditions are not part of the production app; this is still unacceptable release-tooling debt. |
| `vite@5.4.21` | High | **Upgrade required with toolchain compatibility validation.** The Windows `server.fs.deny` advisory has no patched 5.x line; patched lines start at 6.4.3. The described condition requires a network-exposed Vite dev server plus Windows/NTFS conditions, not the deployed static bundle, but the development tool still needs a supported patched branch. |
| `postcss@8.5.8` | High | **Upgrade required.** Refresh to at least the patched 8.5 line; R3 targets `>=8.5.23` so the later incomplete-fix follow-up is also covered. ChessAnvil processes repository-controlled CSS during its build; no attacker-controlled CSS processing surface was demonstrated. |
| `nanoid@3.3.11` | High | **Upgrade required.** The audit records multiple high advisories with fixes through the 3.3.x line; R3 targets `>=3.3.18`. It is transitive build tooling in this tree. |
| `browserslist@4.28.1` | High | **Upgrade required.** R3 targets `>=4.28.7`, whose release notes cover the 2026 memory-growth and prototype-write fixes. ChessAnvil uses developer-controlled Browserslist config rather than user-supplied stats/query data. |

## Temporarily accepted residual

### `braces@3.0.3` — High, no patched version currently published

The September 2026 advisory covers stack exhaustion from deeply nested attacker-controlled brace/glob patterns and currently lists no patched version. In ChessAnvil the package is reachable through Tailwind/chokidar/micromatch build tooling; the application does not accept remote/user glob expressions and the production browser does not execute this package.

R3 therefore records this as a **known build-only residual with constrained input**, not as “fixed.” Keep build/watch tooling local, do not expose a file-watching/build service to untrusted input, and remove/update this exception as soon as an upstream patched dependency path is available. A future `pnpm audit` must still surface it explicitly rather than silently ignoring it.

## Lockfile remediation contract

Do **not** hand-edit package integrity hashes. On a connected UserLAnd environment:

1. Run `CHESSANVIL_REPAIR_R3_REFRESH_DEPENDENCIES_USERLAND.sh`.
2. Let pnpm update the direct tooling packages and refresh compatible transitives.
3. Run a fresh `pnpm audit --json`.
4. There must be no untriaged critical/high advisory. `braces` may remain only while no patch exists and only with the constrained build-only rationale above.
5. Run TypeScript, Biome, the complete unchanged-intent Vitest suite, production build, source/security audits and `caffeine check --fix` on the exact refreshed tree.

If a required major tooling upgrade breaks the supported CaffeineAI build chain, stop rather than forcing an override; record the incompatibility and choose a supported patched version/path.

## Primary advisory references checked

- Seroval GHSA-mv8w-475r-vwqw: https://github.com/lxsmnsyc/seroval/security/advisories/GHSA-mv8w-475r-vwqw
- Vitest GHSA-5xrq-8626-4rwp: https://github.com/advisories/GHSA-5xrq-8626-4rwp
- Vitest GHSA-p63j-vcc4-9vmv: https://github.com/advisories/GHSA-p63j-vcc4-9vmv
- Vitest GHSA-82fw-gwwq-j7x9: https://github.com/advisories/GHSA-82fw-gwwq-j7x9
- Vite GHSA-fx2h-pf6j-xcff: https://github.com/advisories/GHSA-fx2h-pf6j-xcff
- Lodash GHSA-r5fr-rjxr-66jc: https://github.com/advisories/GHSA-r5fr-rjxr-66jc
- PostCSS GHSA-r28c-9q8g-f849: https://github.com/advisories/GHSA-r28c-9q8g-f849
- Browserslist advisories: https://github.com/browserslist/browserslist/security/advisories
- Braces GHSA-vfj7-8cjw-p6xm: https://github.com/advisories/GHSA-vfj7-8cjw-p6xm
