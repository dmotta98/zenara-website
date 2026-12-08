# Keepalive Monitoring Specification

## Purpose
Scheduled liveness ping per environment (`app/api/keepalive`).
Tags: (a) Vitest, (b) CI, (c) manual.

## Requirements

### Requirement: Per-env matrix
`keepalive.yml` MUST ping `desa` and `prod` with each env's own `SITE_URL` and `KEEPALIVE_SECRET`, and MUST live on the default branch.

#### Scenario: Both succeed (b)
- GIVEN both envs have secrets configured
- WHEN the workflow is dispatched
- THEN both matrix legs report success

#### Scenario: One env down (b)
- GIVEN desa returns non-2xx
- WHEN the matrix runs
- THEN the desa leg fails and the prod leg is unaffected

#### Scenario: Wrong secret (a)
- GIVEN a bad `KEEPALIVE_SECRET`
- WHEN the route is called
- THEN it responds unauthorized (existing test coverage extended if needed)

### Requirement: Idle limitation documented
Docs MUST state scheduled runs stop after 60 days of repo inactivity.

#### Scenario: Docs check (c)
- GIVEN docs are synced
- WHEN reviewed
- THEN the limitation appears in docs/09 or docs/07
