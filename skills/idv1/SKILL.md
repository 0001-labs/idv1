---
name: idv1
description: Annotate a codebase with IDv1 and read its codes. Use when a repository has no `.id` file and should get one, when choosing shape words, a namespace, taxonomies or names for `.id`, when placing one system under another, or when asked what a six-character code is.
---

# IDv1

Every record gets a six-character code, and one file at the repository root, `.id`, holds the vocabulary. Reference: https://id.0001.dev/docs/spec.

A code has one of five shapes, called by its mask. `L` is a letter, `N` a digit, `X` either.

| Mask | Holds | Words codebases use |
| --- | --- | --- |
| `LLNNNN` | who or what acts | User, Person, Member, Account, Agent, Machine |
| `LLNNLL` | something that holds things | List, Container, Collection, Folder, Board, Category, View |
| `LLLLNN` | a product or project | Product, Project, App, Site |
| `LLLLLL` | one thing kept | Item, Task, Component, Listing, Card, Issue, Document, Post |
| `XXXXXX` | something that happened | Event, Action, Status, Call, Session, Outcome |

## Annotate a bare codebase

1. **Collect the codebase's own words.** Read the schema or models, the routes, the interface labels and the brief. List its nouns for who acts, what holds things, its products, the things it keeps and what happens. Done when every noun points at a table, a type or a label.

2. **Name the five shapes.** Take each word from step 1 before the table above.
   - Use the word a user of the product sees: a marketplace keeps a Listing, a video tool a Clip.
   - One word, singular, capitalised.
   - The kinds are wide. A system only agents use names `LLNNNN` Agent; any container is `LLNNLL`; an action or a status change is `XXXXXX`.
   - When two kinds compete for one shape, the broader word names the shape and the narrower ones become taxonomies in step 4.
   - When the codebase has nothing of a kind, leave that line as its mask. Do not invent a word.

3. **Choose the namespace.** Two capitals from the product's name: its first two letters, or its initials when those are taken (`SH` for Shop). It goes on line 6. Inside a larger system, read the parent's `.id` first and pick a pair it does not list.

4. **Add taxonomies only where a reader needs the kind from the code alone.** A taxonomy is a lowercase pair fixed at the start of one shape: `coLLLL Component`.
   - Good candidates turn up in handovers: components, endpoints, issues, services, outcomes.
   - Take the pair from the name's first two letters (`co`, `is`), or two strong consonants when that pair is taken (`sv` for Service).
   - One shape per taxonomy, and no two taxonomies may match the same codes.
   - A fixed pair spends space: `agNNNN` leaves 10,000 codes. Skip a taxonomy that only repeats the shape word.

5. **Write `.id` and check it.** Five shape lines in mask order, the namespace, then the taxonomies.

   ```text
   Person
   List
   Project
   Part
   Event
   SH Shop
   coLLLL Component
   epLLLL Endpoint
   svNNLL Service
   ```

   Run `health`. Done when it prints `healthy`.

6. **Give things their codes.**
   - Things in source, such as components and endpoints: `allocate SH button coLLLL` writes `SH coAbCd button` into `.id`; the same key returns the same code.
   - Records in a database: add a `code` column beside the record's own key and a unique index on `foldCode(code)`. Claim with `claimCode(pattern, { taken, reserved })`. Build any regular expression with `patternSource(pattern)`, never by hand.
   - A code never changes and is never reused.

7. **Make it stick.** Run `health` in the build. Add this line to the instructions agents read: `Read .id first. Name records by their code, namespaces and taxonomies by their shorthand.`

## Names in `.id`

- **Namespace and taxonomy names** are what people call the thing: `SH Shop`, `epLLLL Endpoint`.
- **An allocation key** is one stable word for what the thing is, not where its file sits: `button`, `checkout-total`, never `src/ui/button.ts`. A moved file keeps its key.
- **A chain** names a code within others: `SH Lamp01-coAbCd Lamp button`.
- **An alias** gives a record a second code, such as a person's handle: `SH Al4821 en4821 Alma`.
- Write a namespaced code as `SH coAbCd`: one space, never a dash. A hyphen joins the codes of a junction.

## One system inside another

A part with its own catalogue gets its own namespace and `.id` in its folder. Otherwise its codes stay in the parent's file.

- The parent lists the child after its own namespace, in alphabetical order: `LT Lighting` in Architecture's file puts Lighting under it.
- The first file to list a namespace is its parent. A child listing its parent only refers to it.
- The host names the top file as `master` and the folders to search as `roots`. Then `system` prints the tree, and `resolve LT coAbCd` answers from Lighting's file from any folder.
- A file nobody lists is reported as unregistered; add its line to its parent.

## What is this code?

Run `resolve` before opening files.

- `resolve coAbCd` gives the shape, the taxonomy, the namespace and what claims the code.
- `resolve SH coAbCd7` also tests the seventh, check character of a hand-written code.
- An unclaimed code gets near matches. It may still be real: database codes are in no `.id`. A host that passes `ask` to `run` answers those in `resolve` too; otherwise ask the application.

## Commands

The package has no binary. A project's own CLI registers the commands; without one, this file is enough:

```js
import '@0001-labs/idv1/register'
const { commands } = await import('@0001-labs/idv1/commands')
const [name = 'overview', ...args] = process.argv.slice(2)
const { code, out } = await commands[name].run({ args, cwd: process.cwd() })
console.log(out)
process.exitCode = code
```

Save it as `id.mjs` and run `node id.mjs health`. Commands: `overview`, `health`, `resolve`, `system`, `hardcoded`, `allocate`. Pass `master` and `roots` to `run` for `system` and cross-file `resolve`. More: https://id.0001.dev/docs/annotate
