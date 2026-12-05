# IDv1

Six-character IDs for agents: five shapes, taxonomy and namespaces, and a command that reads a codebase's `.id` file.

```sh
npm install @0001-labs/idv1
```

```ts
import { codeCandidate, parseCode } from '@0001-labs/idv1'

const candidate = codeCandidate('item')
const parsed = parseCode(candidate)
```

`parseCode(unknown)` returns a discriminated `{ kind, id }` with a shape-branded TypeScript `Id`, or `null`. `codeKind` and the `isCodeOf`/shape predicates use that parser. Validation establishes syntax, not an assigned record. `AccountId`, `ListId`, `ProjectId`, `ItemId` and `EventId` are distinct types.

`codeCandidate(kind)` draws with Web Crypto and returns the corresponding branded ID. All generators use mixed-case ASCII letters. Account and Project accept an optional exact two-letter prefix, preserving case: `codeCandidate('project', { letters: 'AR' })`. Candidates obey word filters; Project also excludes blocked digit pairs. A bounded draw fails after 1,000 attempts. An injected `random` must return finite numbers in `[0, 1)`. These are candidate generators, not allocators: claim a candidate in its namespace and store it next to the record's UUID. A code is a short handle for agents, not a permanent identity; when a pool runs out it resets and its codes are issued again.

`ID_CAPACITY` counts the five structural pools before generation filters; `TOTAL_ID_CAPACITY` is their sum. Event is part of the main API, without a separate expanded classifier. Scan encoding retains its checksum and payload format, accepts exactly the same six-character IDs, and all scanner paths support all five shapes. Scan results are branded IDs; use `parseCode` to read their kind.

## The idv1 command

A codebase that uses IDv1 keeps one `.id` file at its root: its namespaces and taxonomies, each with its shorthand and real name, then its parts and the facts between them ([format](https://idv1.0001.dev/docs/annotate)). The `idv1` command reads it from any folder below:

```sh
npx idv1 directory        # namespaces, taxonomies, the parts as a tree, the facts
npx idv1 status              # counts by shape and taxonomy, and whether it is healthy
npx idv1 health              # every broken rule; exits 1 so it can run in a build
npx idv1 resolve co14Ch      # one id, a -SH- qualified id or a junction, with its facts
```

It runs on Node 22.18 or later. The same functions are exported for apps: `readDirectory`, `directoryHealth`, `resolveCode`, `taxonomyOf`, `describeDirectory`, `describeStatus` and `runDirectoryCommand`.

The package ships TypeScript source. Bundlers and `tsx` read it as is; for a plain Node script, import `@0001-labs/idv1/register` first, then load the code that imports the package with `await import()`.

## Explorer utility

Import `createExplorer` and `mountExplorer` from `@0001-labs/idv1/explorer`, and `@0001-labs/idv1/explorer.css` for the browser view. Supply `ExplorerData`: namespace names, shapes, taxonomies, identifiers, nodes and their links. The utility owns drill-down, counts, identifier resolution, taxonomy highlighting, keyboard navigation and URL history. Optional `collections` carry existing source records and lazy `load` functions; records may link to their host’s details with `href`. It contains no application records or network requests.

`createExplorer(data)` returns `entries(path)`, `title(path)` and `stepName(path, depth)` for any renderer. `mountExplorer(element, data)` renders that model and returns a cleanup function. Theme it with the `--idv1-explorer-*` CSS variables; its host owns loading and authorization.

## Upgrading from 0.3.x to Release 1

Release 1 uses five shapes. Here `L` is an ASCII letter and `N` is a digit.

| Kind | Shape |
| --- | --- |
| Account | `LLNNNN` |
| List | `NNLLLL` |
| Project | `LLLLNN`, formerly also accepted as Account |
| Item | `LLNN` followed by two ASCII letters or digits, with at least one letter |
| Event | Any remaining string of exactly six ASCII letters or digits |

Use the root export and `parseCode` in place of the `advanced` subpath and its classifier. The Product kind and studio-specific account reservations were removed. Keep reservations in the application, choose the intended shape for each former Product use, and review stored codes before changing how your app classifies them.

## Documentation

The [IDv1 specification](https://idv1.0001.dev/docs/spec) is the authoritative reference for identifier shapes, namespaces, taxonomy, allocation and message examples. See the [documentation index](https://idv1.0001.dev/docs) for the remaining guides.

[MIT license](LICENSE)
