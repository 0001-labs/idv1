# IDv1

Six-character IDs with five structural shapes, named by their patterns. Applications choose what those shapes mean.

```sh
npm install @0001-labs/idv1
```

```ts
import { codeCandidate, parseCode, type LLLLLLId } from '@0001-labs/idv1'

const candidate: LLLLLLId = codeCandidate('LLLLLL')
const parsed = parseCode(candidate)
```

`parseCode(unknown)` returns `{ shape, id }` with a shape-branded ID, or `null`. `codeShape` and `isCodeOf(shape, value)` use the same parser. The types are `LLNNNNId`, `LLNNLLId`, `LLLLNNId`, `LLLLLLId` and `XXXXXXId`, also available as `Id<Shape>`. Validation establishes syntax, not an assigned record.

| Shape | Structure |
| --- | --- |
| `LLNNNN` | Two ASCII letters, four digits |
| `LLNNLL` | Two letters, two digits, two letters |
| `LLLLNN` | Four ASCII letters, two digits |
| `LLLLLL` | Six ASCII letters |
| `XXXXXX` | Every remaining exact six-character ASCII base62 string |

`codeCandidate(shape)` draws with Web Crypto. All shapes accept an optional exact two-letter prefix, preserving case. Candidates obey word filters; `LLLLNN` also excludes blocked digit pairs. A bounded draw fails after 1,000 attempts. An injected `random` must return finite numbers in `[0, 1)`. Claim a candidate in its namespace and store it beside the record’s UUID. A code is a short handle; its pool can reset and reissue codes.

`ID_CAPACITY` is keyed by the same patterns and counts structural capacity before generation filters. `TOTAL_ID_CAPACITY` is their sum. Scan encoding keeps its checksum and payload format; `parseCode` reads the shape of a branded scan result. `isScanIdOf(shape, value)` checks one shape.

## The idv1 command

A codebase keeps its vocabulary in a `.id` file of plain-text entries separated by spaces or line breaks. The first five physical lines name the shapes in pattern order (`LLNNNN`, `LLNNLL`, `LLLLNN`, `LLLLLL`, `XXXXXX`); an entry left as its pattern keeps no name, and a shape name is a label, not a taxonomy reservation. After them, two capitals and a name are a namespace, and a six-character pattern starting with one lowercase pair and a name is a taxonomy, which carries its shape. Two uppercase letters start a namespace; a lowercase pair followed by four pattern letters starts a taxonomy. Names may contain spaces. Namespaces start on line 6. After the five shape lines, whole-line `#` comments and blank lines are ignored. The writer emits one entry per line without blank lines and sorts taxonomies in shape order. Static allocations live in the owning namespace’s `.id`, as `AB coAbCd = button`. `Directory.allocations` stores namespace, code and stable key. Subfolders inherit the nearest `.id`; paths are lookup keys, never inputs to minting. Keep a key stable when moving its implementation. Database rows may keep codes in their own columns.

```text
User
List
Product
Item
Event
SH Shop
coLLLL Component
svXXXX Service
```

```sh
npx idv1 allocate AB button coLLLL
npx idv1 directory        # the vocabulary, and whether it is healthy
npx idv1 health           # exits 1 with each problem
npx idv1 resolve co12Ca   # the shape, taxonomy and namespace a code reads as
npx idv1 hardcoded src    # exits 1 with each quoted "NS code" written into source
```

The allocation command locks the file, reads existing claims, and atomically replaces it. Repeating a namespace/key returns its original code. Claims are unique within a namespace; separate namespaces may reuse a code. A failed process may leave a lock directory: check that its process has stopped before removing it. All writers must use this command for new claims. Existing vocabulary and identifier entries keep their syntax.

The same operations are exported: `readDirectory`, `writeDirectory`, `directoryHealth`, `resolveCode`, `taxonomyOf`, `describeDirectory`, `runDirectoryCommand` and `hardcodedCodes`. `recordHealth(directory, records, released)` checks an app's coded records against its `.id`: each code parses, fits its taxonomy pattern, sits in a declared namespace and is unique, and a record's code matches the one it was released with. Run both before every release, so codes are read from records and never typed into code. To give database rows codes, store each in a column beside the row's own key: `mintCode(pattern, { taken })` draws an unused code for a shape or taxonomy pattern (`XXerXX`, `doNNXX`; `at` fixes characters such as an operation pair), and `backfillCodes(rows, pattern, { taken })` codes the rows kept before the column existed.

The package ships TypeScript source. Bundlers and `tsx` read it directly. Plain Node 22.18 or later imports `@0001-labs/idv1/register` first, then dynamically imports the package.

## Explorer utility

Import `createExplorer` and `mountExplorer` from `@0001-labs/idv1/explorer`, and `@0001-labs/idv1/explorer.css` for the browser view. Supply `ExplorerData`: namespace names, shapes, taxonomies, identifiers, nodes and links. The root lists the shapes by their plural names, then namespaces, taxonomies and identifiers. The utility owns drill-down, counts, identifier resolution, taxonomy highlighting, keyboard navigation and URL history.

Optional `collections` carry source records and lazy `load` functions. Records may link to host details with `href`. The utility contains no application records or network requests. `createExplorer(data)` returns `entries(path)`, `title(path)`, `stepName(path, depth)` and `load(path)`. `mountExplorer(element, data)` renders it and returns a cleanup function. Theme it with `--idv1-explorer-*` CSS variables; the host owns loading and authorization.

## Upgrading from 1.x

Release 3 keeps `.id` to vocabulary: `Directory` holds shapes, namespaces and taxonomies; `Part`, facts and `idv1 status` are gone, and `idv1 health` names every other line it finds. `readDirectory` still reads the JSON form.

Release 2 changes API names, not code grammar, scan payloads or capacity. Replace semantic shape arguments with patterns, `parseCode(...).kind` with `.shape`, and `codeKind` with `codeShape`. Use `codeCandidate(shape)` and `isCodeOf(shape, value)` in place of per-kind wrappers. Regex constants are pattern-named, such as `LLLLLL_CODE`; `blockedLLLLNNCode` replaces the semantic name of its filter. `.id` part and taxonomy `shape` values use patterns. Keep application words in the optional `shapes` map.

## Documentation

The [specification](https://idv1.0001.dev/docs/spec) owns the code design. [MIT license](LICENSE).

## Release 4

The five masks are `LLNNNN`, `LLNNLL`, `LLLLNN`, `LLLLLL` and the remaining `XXXXXX` codes. Taxonomy always starts at position zero. Namespace is external context, never inferred from letters inside a code. Upgrading requires reminting affected records and their references; existing applications stay on their pinned release until migrated. Total structural capacity remains 62⁶; a pool can reset and reissue short handles when exhausted. Keep durable record keys and allocation context separate from those handles.

`overviewHtml({ directory, records, namespaceIds })` from `@0001-labs/idv1/overview` renders separate Shapes, Taxonomies and Namespaces tables. Import `@0001-labs/idv1/overview.css` for the base layout; hosts supply theme variables. Namespace labels contain no dashes. Capacities come from the package; record counts come from the supplied catalogue.

Identifiers follow the taxonomies, one per line: namespace, the identifier joined to the code it names, then its name, as in `SY Cc1001-ha1001 Claude Code`. `Directory.identifiers` holds them, `writeDirectory` writes them and `directoryHealth` checks that each names a declared namespace and joins two different codes.

A namespaced code is written `SY coAbCd`: namespace, one space, code, never dashes. `namespacedCode` writes it, `splitNamespaced` reads it, and `dashedNamespaces(files)` finds the old dashed form so a check can refuse it. Explorer node IDs, `resolveCode`, `recordHealth` and `hardcodedCodes` all use this form.
