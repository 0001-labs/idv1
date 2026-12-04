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

## Identifier design · five shapes

Current identifier design · 4 December 2026. Five universal shapes, with namespace and taxonomy defined separately.

An ID has exactly six case-sensitive ASCII characters: `A–Z`, `a–z`, `0–9`. `L` means any of 52 letters, `N` any of 10 digits, and `X` any of 62 letters or digits. Spaces below only group three pairs for reading; stored IDs are unspaced.

| Shape | Pattern | Purpose | Exact capacity before filters |
| --- | --- | --- | ---: |
| Event | `XX XX XX` | Occurrence, invocation, outcome, session, trace or scan | 54,298,494,784 |
| Item | `LL NN XX` | Independently addressed issue, component, task or document | 1,012,377,600 |
| Project | `LL LL NN` | Software project, initiative or physical product; kind in the record | 731,161,600 |
| List | `NN LL LL` | Collection, folder, board, saved view or app screen | 731,161,600 |
| Account | `LL NN NN` | Human or machine principal | 27,040,000 |

An Item's last pair cannot both be digits. Classify Account, List, Project and Item first; every remaining exact six-character base-62 string is Event-shaped. These disjoint sets sum to `62⁶ = 56,800,235,584`. Project and List tie. Their formulas are `52⁴ × 10²` and `10² × 52⁴`; Account is `52² × 10⁴`; Item is `52² × 10² × (62² − 10²)`. Event is the remainder.

There is no separate Product shape in this design. `ARbd42` and `Lamp01` illustrate software and physical Project kinds. A view keeps its ID when its query changes; displayed items keep their own IDs. An ID identifies a record, never a role, grant or proof of access.

Freeze this partition within this format. New application kinds use taxonomy subsets, not another global shape that would reclassify stored Events. Syntactic acceptance does not establish assignment or record validity. Distinguish structural capacity, generator envelope, reservations, usable capacity after exclusions, and observed use. Uppercase-only List issuance has 45,697,600 candidates, while mixed-case List syntax accepts 731,161,600.

### Namespace outside, taxonomy inside

A namespace is the owning catalogue and lookup scope, separate from the six-character local ID. All examples below are fabricated, unassigned illustrations. The proposed external spelling is `-AA-` followed by the local ID: `-AR-is31Km` and `-EX-is31Km` identify different records. `AR` illustrates a fabricated Architecture catalogue; `EX` illustrates a separate Example catalogue. Neither pair is an actual registry assignment. For a Project, a local convention may fix its uppercase namespace pair first: `AR LL NN` gives 270,400 candidates; `ARbd42` is illustrative. A real namespace register owns pair assignments. A scoped registry claims unique two-uppercase-letter namespace pairs (676 possible); across registries retain the full canonical project identity.

Taxonomy says what reserved characters mean within one namespace. The fictional Architecture catalogue proposes the following local lowercase pairs; these are application taxonomy, not universal shape rules. Examples illustrate the design; they do not allocate records.

| Shape | Illustrative local taxonomy | Pattern | Example | Structural capacity |
| --- | --- | --- | --- | ---: |
| Event | Tool call | `tc OP XX` | `tcGE8q` | 3,744 per operation |
| Event | Success | `XX su XX` | `7Qsu4m` | 14,235,536 |
| Event | Error | `XX er XX` | `7Qer4m` | 14,235,536 |
| Item | Component | `co NN XX` | `co18Bu` | 374,400 |
| Item | Issue | `is NN XX` | `is31Km` | 374,400 |
| List | Permission definition | `NN pe LL` | `07peRD` | 270,400 |
| List | View | `NN vw LL` | `18vwIN` | 270,400 |
| List | Requirements | `NN rq LL` | `05rqDB` | 270,400 |
| Account | Agent | `ag NN NN` | `ag1204` | 10,000 |
| Account | Engineer | `en NN NN` | `en4821` | 10,000 |
| Account | Harness identity | `ha NN NN` | `ha0001` | 10,000 |

A fixed middle-pair Event tag such as su or er has `62⁴ − 2 × 52² × 10² = 14,235,536` structural candidates. The illustrative Tool call convention instead fixes lowercase tc first and an uppercase operation pair OP (GE = GET, PU = PUT), then a suffix whose two characters cannot both be digits: `62² − 10² = 3,744` per operation per namespace. `tcGE8q` is Event-shaped; reject Project-shaped `tcGE42`. Operation pairs express proposed domain semantics, not the MCP transport method. Support requires an explicit provider adapter. Fixed Item pairs leave `100 × (62² − 100) = 374,400`; fixed List middle pairs leave `100 × 52² = 270,400`, or 67,600 with uppercase-only tails. Account literal pairs each leave 10,000. Never sum overlapping subsets or independent namespaces as one global pool.

A Tool call is one actual invocation linked to its tool definition. Success/Error identify actual outcome occurrences. A definition is a catalogue record; an invocation is an Event referencing it. Do not reuse one identifier for both. Definition records and invocation Events require disjoint taxonomy claims or separate namespaces.

Requirements is a set/checklist of prerequisites pointing to existing permissions or components; each requirement need not get another ID. Component is one entity; project edges express uses, builds for and connects to. A harness uses Account only when it has its own acting identity; a descriptive harness/tool record is a Component. Engineer/employee categories confer no access and do not rename a human account.

In Permission, `NN` is a reference slot, `pe` the literal tag, `LL` an entry label slot. An illustrative table can map `07 → ARbd42` and `08 → Al4821`; neither mapping is assigned, and the slot need not match target digits. Randomly draw and atomically claim at most 100 keys per table, resolve through that table, and never reassign a live key. Capacity counts slot/label combinations, not 270,400 reference keys. Grants link full principal, permission and resource/scope IDs; a permission definition is not itself a grant.

### Allocation

Claim IDs atomically within their namespace. Register mutually exclusive taxonomy masks; generic fallback pools exclude reserved masks. Filters, existing assignments, reservations and tombstones reduce usable capacity by their union, without double subtraction. Preserve case in storage and routes, keep IDs stable across renames, retain tombstones and never reuse identities. Naming namespace remains immutable; current ownership is an edge. Resolve each junction member separately.

This design has exactly the five shapes above. There is no digit-first Project shape, separate Product shape, old-code resolver or compatibility alias layer. Project uses `LLLLNN`; Event is precisely the remainder after the other four shapes.

The external `-AR-` qualifier is distinct from a junction joining six-character IDs. It is not a token in the separate numeric-reference agent-message grammar. QR/scan payloads, app strings (P/K/Q/Z), dictionaries and agent messages are separate specifications; this identifier design does not add fields to those wire formats.

## Illustrative two-token messages

This is a design proposal, not syntax added to the installed numeric-reference parser. Namespace AR means the fabricated Architecture catalogue and is declared outside the lines. Every example is unassigned; events and requirements lists are imaginary.

```text
ARbd42 4Qer7N
is31Km 27rqQA
tcGE8q 6Bsu2M
```

Within this agreed message type only, the object's local taxonomy supplies the reading: er = had error; rq = needs a requirements list; su = had success. The subject remains its own record. These lines contain no separate relation token. General or ambiguous graphs need an explicitly agreed message type or relation; the shorthand does not replace arbitrary graph semantics.

QR/scan payloads, existing app strings and numeric-reference messages retain their separate wire specifications and parser behavior. External namespace qualification is not retroactively added to those parsers.

[MIT license](LICENSE)
