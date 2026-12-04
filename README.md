# IDv1

An ID system for short, memorable IDs that are easy to keep unique.

```sh
npm install @0001-labs/idv1
```

```ts
import { codeCandidate, parseCode } from '@0001-labs/idv1'

const candidate = codeCandidate('item')
const parsed = parseCode(candidate)
```

`parseCode(unknown)` returns a discriminated `{ kind, id }` with a shape-branded TypeScript `Id`, or `null`. `codeKind` and the `isCodeOf`/shape predicates use that parser. Validation establishes syntax, not an assigned record. `AccountId`, `ListId`, `ProjectId`, `ItemId` and `EventId` are distinct types.

`codeCandidate(kind)` draws with Web Crypto and returns the corresponding branded ID. All generators use mixed-case ASCII letters. Account and Project accept an optional exact two-letter prefix, preserving case: `codeCandidate('project', { letters: 'AR' })`. Candidates obey word filters; Project also excludes blocked digit pairs. A bounded draw fails after 1,000 attempts. An injected `random` must return finite numbers in `[0, 1)`. These are candidate generators, not allocators: use a unique constraint or a transaction to claim a candidate in your app.

`ID_SPACE` counts the five structural pools before generation filters; `TOTAL_ID_SPACE` is their sum. Event is part of the main API, without a separate expanded classifier. Scan encoding retains its checksum and payload format, accepts exactly the same six-character IDs, and all scanner paths support all five shapes. Scan results are branded IDs; use `parseCode` to read their kind.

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
