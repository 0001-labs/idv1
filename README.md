# IDv1

Six-character IDs with five structural shapes, named by their patterns. Applications choose what those shapes mean.

```sh
npm install @0001-labs/idv1
```

```ts
import { codeCandidate, parseCode, type LLNNXXId } from '@0001-labs/idv1'

const candidate: LLNNXXId = codeCandidate('LLNNXX')
const parsed = parseCode(candidate)
```

`parseCode(unknown)` returns `{ shape, id }` with a shape-branded ID, or `null`. `codeShape` and `isCodeOf(shape, value)` use the same parser. The types are `LLNNNNId`, `NNLLLLId`, `LLLLNNId`, `LLNNXXId` and `XXXXXXId`, also available as `Id<Shape>`. Validation establishes syntax, not an assigned record.

| Shape | Structure |
| --- | --- |
| `LLNNNN` | Two ASCII letters, four digits |
| `NNLLLL` | Two digits, four ASCII letters |
| `LLLLNN` | Four ASCII letters, two digits |
| `LLNNXX` | Two letters, two digits, two letters or digits; the final pair contains at least one letter |
| `XXXXXX` | Every remaining exact six-character ASCII base62 string |

`codeCandidate(shape)` draws with Web Crypto. `LLNNNN` and `LLLLNN` accept an optional exact two-letter prefix, preserving case. Candidates obey word filters; `LLLLNN` also excludes blocked digit pairs. A bounded draw fails after 1,000 attempts. An injected `random` must return finite numbers in `[0, 1)`. Claim a candidate in its namespace and store it beside the record’s UUID. A code is a short handle; its pool can reset and reissue codes.

`ID_CAPACITY` is keyed by the same patterns and counts structural capacity before generation filters. `TOTAL_ID_CAPACITY` is their sum. Scan encoding keeps its checksum and payload format; `parseCode` reads the shape of a branded scan result. `isScanIdOf(shape, value)` checks one shape.

## The idv1 command

A codebase keeps a `.id` file of plain lines, one entry a line, read by the shape of its first word. The first five lines name the shapes in pattern order (`LLNNNN`, `NNLLLL`, `LLLLNN`, `LLNNXX`, `XXXXXX`); a line left as its pattern keeps no name, and a shape name is a label, not a taxonomy reservation. After them, two capitals are a namespace; a six-character pattern holding one lowercase pair is a taxonomy, and carries its shape; three codes with an `r` relation between them are a fact; anything else is an id and its name, with ` @ path` when it lives in a folder. Blank lines and `#` comments are free. `readDirectory` still reads the JSON form; `writeDirectory` writes this one.

```text
User
List
Product
Item
Event

SH Shop

coNNXX Component
NNsvLL Service

SHop01 Shop @ .
co12Ca Cart @ src/cart
02svSt Stripe

SHop01 rHasPt co12Ca
```

```sh
npx idv1 directory
npx idv1 status
npx idv1 health
npx idv1 resolve co14Ch
```

The same operations are exported: `readDirectory`, `directoryHealth`, `resolveCode`, `taxonomyOf`, `describeDirectory`, `describeStatus` and `runDirectoryCommand`.

The package ships TypeScript source. Bundlers and `tsx` read it directly. Plain Node 22.18 or later imports `@0001-labs/idv1/register` first, then dynamically imports the package.

## Explorer utility

Import `createExplorer` and `mountExplorer` from `@0001-labs/idv1/explorer`, and `@0001-labs/idv1/explorer.css` for the browser view. Supply `ExplorerData`: namespace names, shapes, taxonomies, identifiers, nodes and links. The utility owns drill-down, counts, identifier resolution, taxonomy highlighting, keyboard navigation and URL history.

Optional `collections` carry source records and lazy `load` functions. Records may link to host details with `href`. The utility contains no application records or network requests. `createExplorer(data)` returns `entries(path)`, `title(path)`, `stepName(path, depth)` and `load(path)`. `mountExplorer(element, data)` renders it and returns a cleanup function. Theme it with `--idv1-explorer-*` CSS variables; the host owns loading and authorization.

## Upgrading from 1.x

Release 2 changes API names, not code grammar, scan payloads or capacity. Replace semantic shape arguments with patterns, `parseCode(...).kind` with `.shape`, and `codeKind` with `codeShape`. Use `codeCandidate(shape)` and `isCodeOf(shape, value)` in place of per-kind wrappers. Regex constants are pattern-named, such as `LLNNXX_CODE`; `blockedLLLLNNCode` replaces the semantic name of its filter. `.id` part and taxonomy `shape` values use patterns. Keep application words in the optional `shapes` map.

## Documentation

The [specification](https://idv1.0001.dev/docs/spec) owns the code design. [MIT license](LICENSE).
