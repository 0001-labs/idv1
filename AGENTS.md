# IDv1

> **Read first:** `/Users/joachim/.agents/harness-instructions.md` (harness instructions), `/Users/joachim/0001/AGENTS.md` (0001). This file wins where they differ.

Ezo list: [`35nuCA`](https://ezo.gs/35nuCA) (IDv1), where this project's documentation lives.

The five-shape identifier library: `LLNNNN`, `LLNNLL`, `LLLLNN`, `LLLLLL`, and `XXXXXX` as the remaining exact six ASCII base62 strings. Applications choose words in `.id`’s optional `shapes` map; names do not reserve taxonomies. `directory.ts` assembles the API from `identifier.ts`, `namespace.ts`, `taxonomy.ts`, the `.id` model in `idv1.ts`, and the capacity, blocked-word and scan utilities. `parseCode` owns classification and branding; generators, junctions and scans use it. `util/overview.ts` renders separate shape, taxonomy and namespace lists; `util/explorer.ts` owns the reusable graph explorer and browser mount; a record without children shows its value without an empty-list message. Hosts supply records, lazy source collections, authentication and theme variables. Public MIT source on GitHub and npm: no personal identifiers or product addresses in library code. The public specification owns the code design; README covers usage. App wire formats remain separate.

`idv1.ts` reads five shape lines followed by space- or line-separated namespaces and taxonomies, and writes `.id` without blank lines in shape order (shapes, namespaces, taxonomies; static allocations follow as `NS code = stable-key`; database codes stay in their records) and backs the `idv1` command (`bin/idv1.mjs`: directory, health, resolve, allocate). The package ships TypeScript source, and Node refuses to strip types under `node_modules`, so `register.mjs` (exported as `@0001-labs/idv1/register`) installs in-thread hooks that strip the package's own types; the bin and plain Node consumers such as System's `system` command import it first. Test the command from a packed install (`pnpm pack`, then `npm i` the tarball in a temporary folder), not only from the repo.

Release 4 puts taxonomy first and keeps namespace external. See README for migration. Sync 1 copies and dependency pins move only when a consumer explicitly upgrades.

## System parts

System node: `id1` ([map](https://system.0001.dev/system?focus=id1)). Follow the studio’s Selecting System requirements workflow; inspect current edges for Stack dependencies and their evidence.

- Recorded relationships — shared: `documentation`; dependency: `sharing`.
- Decisions/exceptions: Putting it in a product below leaves database uniqueness and domain terminology to consumers. IDv1 supplies identifiers, not authentication.
- Coverage: relationships select guides, not proof of acceptance. Proposed (`opportunity`) and unknown (`unverified`) relationships stay distinct; verify applicable requirements for the current change.

## Scripts

- `vp run check` — type-check
- `vp run release patch --dry-run` — rehearse the current npm release workflow; see the studio brief for publishing. Use `current` to retry a failed tag push and GitHub Actions to rerun a failed publish
- `vp run release:pilot` — rehearse numbered releases from a clean `main`. It derives the next integer from npm, checks Git tags and packs Release N as `N.0.0` in a temporary export. Keep the published version in the source manifest until System's inventory can read the release integer. Record breaking API changes separately in release notes.

## Putting it in a product

Copy it with Sync 1: `"ID 1": { "ids": { "to": "shared/idv1" } }` in the product's `sync.json`, then `sync1`. The folder belongs to the copy whole; never edit it. The product keeps its own database side: drawing a candidate until it is free, the `code` field and its `by_code` index, a backfill, and its own words for the kinds (Peer calls an item a listing, Ins a clip and a list a category). Choose the shape by what the thing is, as the [public specification](https://idv1.0001.dev/docs/spec) says: a person is an account, something that holds things is a list, one thing kept is an item. Draw codes with `codeCandidate(shape)` or a template that keeps the specification's rules, and read them with `isCodeOf(shape, …)` rather than a product's own patterns.

## Git commits

- Public on GitHub at `0001-labs/IDv1`, pushed as `Jo4712`. English commit messages, no Co-Authored-By lines.

## GitHub Communication

- Never write comments on GitHub. The PR description is the only allowed PR text, and it must stay minimal.
