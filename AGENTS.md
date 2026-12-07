# IDv1

> **Read first:** `/Users/joachim/.agents/harness-instructions.md` (harness instructions), `/Users/joachim/0001/AGENTS.md` (0001). This file wins where they differ.

Ezo list: [`35nuCA`](https://ezo.gs/35nuCA) (IDv1), where this project's documentation lives.

The five-shape identifier library. **One source:** [id.0001.dev](https://id.0001.dev/docs) documents everything, the [spec](https://id.0001.dev/docs/spec) the code design and `.id`, [Annotate](https://id.0001.dev/docs/annotate) the package and its commands; the site's brief says how to edit it. There is no README: a change to behaviour updates those pages in the same task. Public MIT source on GitHub and npm: no personal identifiers or product addresses in library code. App wire formats remain separate.

`directory.ts` assembles the API; `parseCode` owns classification and branding, and generators, junctions and scans use it. `idv1.ts` reads and writes `.id`. There is no binary: `commands.mjs` exports `overview`, `health`, `resolve`, `tree`, `hardcoded` and `allocate` as `{ usage, summary, run({ args, cwd }) → { code, out } }`, and each host CLI registers the ones it wants under its own names (System: `system id …`). A host that passes `master` (its top `.id`) and `roots` (folders to search for the others) makes `resolve` and `tree` cross files: `tree.ts` walks down from the master, the first file to list a namespace is its parent, and a child's file opens only when asked for. A host may also pass `ask({ namespace, id })`: `resolve` calls it for each well-formed code and prints the record it returns (`kind`, `title`, `status`, `parent`, `items` as a count, `link`), which is how codes kept in a database, and what a list holds, are answered. `util/graph` draws that tree, opening one path at a time. `skills/idv1/SKILL.md` ships in the package: the procedure for annotating a bare codebase and reading codes; it changes with the commands and the `.id` format. Node refuses to strip types under `node_modules`, so `register.mjs` strips the package's own; plain Node consumers import it first. Test the commands from a packed install (`pnpm pack`, then `npm i` the tarball in a temporary folder), not only from the repo. `vectors.json` is the spec's test data, shipped in the package: every reader in another language runs it, and its `spec` number is the package's major. Sync 1 copies and dependency pins move only when a consumer explicitly upgrades.

## Stands alone

IDv1 is for anyone to use on their own. It is not tied to 0001 or to System, which is only one host that uses it. Nothing in the package, the spec, the skill, the tests or the docs site names or needs 0001, System or another 0001 product, and no concept, command, file or export is called “system”. A host passes in what is its own (`master`, `roots`, `ask`). Examples use made-up names (`AR Architecture`, `SH Shop`) and made-up people.

## System parts

System node: `id1` ([map](https://sy.0001.dev/system?focus=id1)). Follow the studio’s Selecting System requirements workflow; inspect current edges for Stack dependencies and their evidence.

- Recorded relationships — shared: `documentation`; dependency: `sharing`.
- Decisions/exceptions: Putting it in a product below leaves database uniqueness and domain terminology to consumers. IDv1 supplies identifiers, not authentication.
- Coverage: relationships select guides, not proof of acceptance. Proposed (`opportunity`) and unknown (`unverified`) relationships stay distinct; verify applicable requirements for the current change.

## Scripts

**CI: commit immediately, release immediately, push often.** A release is IDv1's deploy: when a change is done and its checks pass, commit it and release it at once, without asking; the release pushes its tag. Push `main` when a work session is done or when Joachim asks.

- `vp run check` — type-check
- `vp run test` — every test file (`node --test`)
- `vp run release patch --dry-run` — rehearse the current npm release workflow; see the studio brief for publishing. Use `current` to retry a failed tag push and GitHub Actions to rerun a failed publish
- `vp run release:pilot` — rehearse numbered releases from a clean `main`. It derives the next integer from npm, checks Git tags and packs Release N as `N.0.0` in a temporary export. Keep the published version in the source manifest until System's inventory can read the release integer. Record breaking API changes separately in release notes.

## Putting it in a product

Copy it with Sync 1: `"ID 1": { "ids": { "to": "shared/idv1" } }` in the product's `sync.json`, then `sync1`. The folder belongs to the copy whole; never edit it. The product keeps its own database side: the `taken` check, the `code` field and its unique `by_code` index, a backfill, and its own words for the kinds (Peer calls an item a listing, Ins a clip and a list a category). Choose the shape by what the thing is, as the [public specification](https://id.0001.dev/docs/spec) says: a person is an account, something that holds things is a list, one thing kept is an item. Claim a code with `claimCode(pattern, { taken })`: `taken` may be async and gets the candidate and its folded key; after 20 refusals it throws `PoolFull`, which means widen the pattern, not retry. Read codes with `isCodeOf(shape, …)`, and where a regular expression is needed (Zod, a route, a mention matcher) build it with `patternSource(pattern)`; never write a product's own pattern.

## Git commits

- Public on GitHub at `0001-labs/IDv1`, pushed as `Jo4712`. English commit messages, no Co-Authored-By lines.

## GitHub Communication

- Never write comments on GitHub. The PR description is the only allowed PR text, and it must stay minimal.
