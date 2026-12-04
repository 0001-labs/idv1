# IDv1

> **Read first:** `/Users/joachim/.agents/harness-instructions.md` (harness instructions), `/Users/joachim/0001/AGENTS.md` (0001). This file wins where they differ.

Ezo list: [`35nuCA`](https://ezo.gs/35nuCA) (IDv1), where this project's documentation lives.

The five-shape identifier library: Account `LLNNNN`, List `NNLLLL`, Project `LLLLNN`, Item `LLNNXX` with a nonnumeric final pair, and Event as the remaining exact six ASCII base62 strings. `parseCode` owns classification and branding; generators, junctions and scan readers use it. `space.ts` counts structural capacity before filters. Public MIT source on GitHub and npm: no personal identifiers or product addresses in library code. Identifiers do not confer access. The [public specification](https://idv1.0001.dev/docs/spec) owns the identifier design; README covers package usage. App wire formats remain separate.

This is a breaking source revision, not a published npm release. Consumers pinned to 0.3.5 or copied by Sync 1 are unchanged. Before upgrading them, replace imports from `advanced`, Product APIs and studio-specific account reservations with their intended current APIs or application-owned policies. Do not sync consumers as part of a package-only task.

## System parts

System node: `id1` ([map](https://system.0001.dev/system?focus=id1)). Follow the studio’s Selecting System requirements workflow; inspect current edges for Stack dependencies and their evidence.

- Recorded relationships — shared: `documentation`; dependency: `sharing`.
- Decisions/exceptions: Putting it in a product below leaves database uniqueness and domain terminology to consumers. IDv1 supplies identifiers, not authentication.
- Coverage: relationships select guides, not proof of acceptance. Proposed (`opportunity`) and unknown (`unverified`) relationships stay distinct; verify applicable requirements for the current change.

## Scripts

- `vp run check` — type-check
- `vp test run` — the tests
- `vp run release --dry-run` — check, test and pack the committed release locally

`package.json` holds the release number. Commit its next integer on `main` and explain breaking API changes in the release notes. Packing turns Release N into npm version `N.0.0`, so range consumers choose when to move to the new release. IDv1 uses its own runner during the pilot.

When publishing is approved, run `vp run release` from the same clean commit. It pushes the npm archive and workflow under the derived tag for GitHub Actions to publish. Retry a failed push from that commit with the same command. Rerun a failed publish in GitHub Actions and verify the version on npm.

## Putting it in a product

Copy it with Sync 1: `"ID 1": { "ids": { "to": "shared/idv1" } }` in the product's `sync.json`, then `sync1`. The folder belongs to the copy whole; never edit it. The product keeps its own database side: drawing a candidate until it is free, the `code` field and its `by_code` index, a backfill, and its own words for the kinds (Peer calls an item a listing, Ins a clip and a list a category). Choose the shape by what the thing is, as the [public specification](https://idv1.0001.dev/docs/spec) says: a person is an account, something that holds things is a list, one thing kept is an item. Draw codes with `codeCandidate(kind)` or a template that keeps the specification's rules, and read them with `isCodeOf(kind, …)` rather than a product's own patterns.

## Git commits

- Public on GitHub at `0001-labs/IDv1`, pushed as `Jo4712`. English commit messages, no Co-Authored-By lines.

## GitHub Communication

- Never write comments on GitHub. The PR description is the only allowed PR text, and it must stay minimal.
