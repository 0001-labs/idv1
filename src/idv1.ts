import { checkCharacter, parseCheckedCode } from './check'
import { foldCode, JUNCTION_SEPARATOR, parseCode, type CodeShape } from './identifier'
import { namespacedCode, namespaceHealth, namespaceOf, splitNamespaced, type Namespace } from './namespace'
import { taxonomyHealth, taxonomyOf, type Taxonomy } from './taxonomy'

export type ShapeNames = Partial<Record<CodeShape, string>>
export type Identifier = { namespace: string; chain: string[]; name: string }
export type Alias = { namespace: string; code: string; of: string; name: string }
export type Link = { namespace: string; code: string; kind: string }
export type Allocation = { namespace: string; code: string; key: string }
export type Directory = { shapes: ShapeNames; namespaces: Namespace[]; taxonomies: Taxonomy[]; allocations?: Allocation[]; identifiers?: Identifier[]; aliases?: Alias[]; links?: Link[]; unread?: string[] }
export type Claim = Allocation | Identifier | Alias
export type NearMatch = { code: string; how: 'look-alike' | 'case' | 'typo' | 'swap'; claim?: Claim }
export type Resolved = { id: string; shape: CodeShape | null; namespace?: Namespace; taxonomy?: Taxonomy; alias?: Alias; aliases?: Alias[]; written?: string; check?: 'passed' | 'failed' | 'needs namespace'; claim?: Claim; near?: NearMatch[] }

const SHAPES: CodeShape[] = ['LLNNNN', 'LLNNLL', 'LLLLNN', 'LLLLLL', 'XXXXXX']
const NAMESPACE_KEY = /^[A-Z]{2}$/
const TAXONOMY_KEY = /^[a-z]{2}[NLXOP]{4}$/
const IDENTIFIER = /^((?:[A-Za-z0-9]{6}-)+[A-Za-z0-9]{6}) (.+)$/
const ALIAS = /^([A-Za-z0-9]{6}) ([A-Za-z0-9]{6}) (.+)$/
const LINK = /^([A-Za-z0-9]{6}) ([A-Za-z0-9]{6})$/
const ALLOCATION = /^[A-Za-z0-9]{6} \S/
const OLD_ALLOCATION = /^([A-Za-z0-9]{6}) = (?=\S)/
const WRITTEN = /^[A-Za-z0-9]{7}$/
export const junctionOf = (identifier: Identifier) => identifier.chain.join(JUNCTION_SEPARATOR)
export const claimedCode = (identifier: Identifier) => identifier.chain[identifier.chain.length - 1]
const list = <T>(value: unknown): T[] => (Array.isArray(value) ? value : []) as T[]
export const patternShape = (pattern: string) => pattern.includes('X') ? 'XXXXXX' : parseCode(pattern.replace(/N/g, '1').replace(/[LOP]/g, 'a'))?.shape ?? null

export function readDirectory(text: string): Directory {
  if (text.trimStart().startsWith('{')) {
    const value = JSON.parse(text) as Partial<Directory> & { parts?: { id: string }[]; facts?: string[] }
    return { shapes: value.shapes ?? {}, namespaces: list(value.namespaces), taxonomies: list(value.taxonomies), allocations: list(value.allocations), identifiers: list(value.identifiers), aliases: list(value.aliases), links: list(value.links), unread: [...list<{ id: string }>(value.parts).map(part => part.id), ...list<string>(value.facts)] }
  }
  const directory: Directory = { shapes: {}, namespaces: [], taxonomies: [], allocations: [], identifiers: [], aliases: [], links: [], unread: [] }
  const lines = text.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#'))
  lines.slice(0, SHAPES.length).forEach((line, index) => { if (line !== SHAPES[index]) directory.shapes[SHAPES[index]] = line })
  const entries = lines.slice(SHAPES.length).map(line => {
    const [key, ...rest] = line.split(' '), name = rest.join(' ')
    return { line, key, rest, name, spaced: NAMESPACE_KEY.test(key), chain: IDENTIFIER.exec(name)?.[1].split(JUNCTION_SEPARATOR), old: OLD_ALLOCATION.test(name) }
  })
  const declarations = new Set(entries.filter(entry => entry.spaced && !entry.chain && !entry.old).filter((entry, index, spaced) => spaced.findIndex(other => other.key === entry.key) === index))
  const claimed = new Set(entries.filter(entry => entry.spaced && !declarations.has(entry)).flatMap(({ key, rest, name, chain }) => (chain ? [chain[0], chain[chain.length - 1]] : ALLOCATION.test(name) ? [rest[0]] : []).map(code => namespacedCode(key, code))))
  for (const entry of entries) {
    const { line, key, rest, name, chain } = entry, entered = entry.spaced && !declarations.has(entry)
    if (entered && chain) directory.identifiers!.push({ namespace: key, chain, name: IDENTIFIER.exec(name)![2] })
    else if (entered && entry.old) { const [code, ...parts] = name.replace(OLD_ALLOCATION, '$1 ').split(' '); directory.allocations!.push({ namespace: key, code, key: parts.join(' ') }) }
    else if (entered && ALIAS.test(name)) directory.aliases!.push({ namespace: key, code: rest[0], of: rest[1], name: rest.slice(2).join(' ') })
    else if (entered && LINK.test(name) && claimed.has(namespacedCode(key, rest[1]))) directory.links!.push({ namespace: key, code: rest[0], kind: rest[1] })
    else if (entered && ALLOCATION.test(name)) directory.allocations!.push({ namespace: key, code: rest[0], key: rest.slice(1).join(' ') })
    else if (entry.spaced) directory.namespaces.push({ shorthand: key, name })
    else if (TAXONOMY_KEY.test(key)) directory.taxonomies.push({ shorthand: key.replace(/[^a-z]/g, ''), name, shape: patternShape(key)!, pattern: key })
    else directory.unread!.push(line)
  }
  return directory
}

const ownerFirst = ([owner, ...rest]: Namespace[]) => owner ? [owner, ...[...rest].sort((a, b) => a.shorthand < b.shorthand ? -1 : 1)] : []

export function writeDirectory(directory: Directory): string {
  return [
    SHAPES.map(shape => directory.shapes[shape] ?? shape),
    ownerFirst(directory.namespaces).map(({ shorthand, name }) => `${shorthand} ${name}`),
    [...directory.taxonomies].sort((a, b) => SHAPES.indexOf(a.shape) - SHAPES.indexOf(b.shape)).map(({ pattern, name }) => `${pattern.replace(/\s/g, '')} ${name}`),
    (directory.allocations ?? []).map(({ namespace, code, key }) => `${namespace} ${code} ${key}`),
    (directory.identifiers ?? []).map(identifier => `${identifier.namespace} ${junctionOf(identifier)} ${identifier.name}`),
    (directory.aliases ?? []).map(({ namespace, code, of, name }) => `${namespace} ${code} ${of} ${name}`),
    (directory.links ?? []).map(({ namespace, code, kind }) => `${namespace} ${code} ${kind}`),
  ].flat().join('\n') + '\n'
}

export function directoryHealth(directory: Directory): string[] {
  const problems: string[] = []
  for (const [shape, name] of Object.entries(directory.shapes)) if (!SHAPES.includes(shape as CodeShape) || typeof name !== 'string' || !name.trim()) problems.push(`Invalid shape name: ${shape}`)
  const seen = (values: string[], what: string) => values.forEach((value, index) => { if (values.indexOf(value) !== index) problems.push(`${what} ${value} is declared twice`) })
  problems.push(...namespaceHealth(directory.namespaces), ...taxonomyHealth(directory.taxonomies))
  seen(directory.namespaces.map(namespace => namespace.shorthand), 'Namespace')
  directory.namespaces.slice(2).forEach((namespace, index) => { const before = directory.namespaces[index + 1]; if (before.shorthand > namespace.shorthand) problems.push(`Namespace ${namespace.shorthand} comes before ${before.shorthand}: after the file's own namespace on line 6, namespaces go in alphabetical order`) })
  seen(directory.taxonomies.map(taxonomy => taxonomy.shorthand), 'Taxonomy')
  const identifiers = directory.identifiers ?? [], aliases = directory.aliases ?? [], links = directory.links ?? []
  seen(identifiers.map(identifier => namespacedCode(identifier.namespace, junctionOf(identifier))), 'Identifier')
  const held = new Set([...(directory.allocations ?? []).map(entry => namespacedCode(entry.namespace, entry.code)), ...identifiers.flatMap(({ namespace, chain }) => [chain[0], chain[chain.length - 1]].map(code => namespacedCode(namespace, code)))])
  const claimed = new Set([...held, ...aliases.map(alias => namespacedCode(alias.namespace, alias.code))])
  const declared = (namespace: string, what: string) => { if (!directory.namespaces.some(entry => entry.shorthand === namespace)) problems.push(`${what} names namespace ${namespace}, which is not declared`) }
  for (const identifier of identifiers) {
    const { namespace, chain } = identifier, junction = namespacedCode(namespace, junctionOf(identifier))
    declared(namespace, `Identifier ${junction}`)
    if (chain.some(code => !parseCode(code)) || new Set(chain).size !== chain.length) problems.push(`Identifier ${junction} must join different codes`)
    for (const code of chain.slice(1, -1)) if (!claimed.has(namespacedCode(namespace, code))) problems.push(`Identifier ${junction} sits within ${code}, which nothing claims`)
  }
  seen(aliases.map(alias => namespacedCode(alias.namespace, alias.code)), 'Alias')
  for (const { namespace, code, of, name } of aliases) {
    const alias = namespacedCode(namespace, code)
    declared(namespace, `Alias ${alias}`)
    if (!parseCode(code) || !parseCode(of) || code === of) problems.push(`Alias ${alias} must join two different codes`)
    if (held.has(alias)) problems.push(`Alias ${alias} is claimed elsewhere; an alias claims its own code`)
    if (!held.has(namespacedCode(namespace, of))) problems.push(`Alias ${alias} is another code for ${of}, which nothing claims`)
    if (!name?.trim()) problems.push(`Alias ${alias} has no name`)
  }
  seen(links.map(({ namespace, code, kind }) => namespacedCode(namespace, `${code} ${kind}`)), 'Link')
  for (const { namespace, code, kind } of links) {
    declared(namespace, `Link ${namespacedCode(namespace, code)}`)
    if (code === kind) problems.push(`Link ${namespacedCode(namespace, code)} must join two different codes`)
    for (const end of [code, kind]) if (!claimed.has(namespacedCode(namespace, end))) problems.push(`Link ${namespacedCode(namespace, code)} ${kind} names ${end}, which nothing claims`)
  }
  for (const { shorthand, name } of directory.namespaces) if (LINK.test(name) && name.split(' ').every(part => parseCode(part))) problems.push(`Namespace ${shorthand} has a name that reads as a link`)
  problems.push(...recordHealth(directory, (directory.allocations ?? []).map(entry => ({ ...entry }))))
  seen((directory.allocations ?? []).map(entry => `${entry.namespace} ${entry.key}`), 'Allocation key')
  for (const { namespace, code, key } of directory.allocations ?? []) {
    if (claimed.has(namespacedCode(namespace, key))) problems.push(`Allocation ${namespacedCode(namespace, code)} has key ${key}, a claimed code, so its line reads as a link`)
    if (!key || /\s/.test(key)) problems.push(`Allocation ${namespacedCode(namespace, code)} has key "${key}"; a key is one word`)
  }
  seen((directory.allocations ?? []).map(entry => namespacedCode(entry.namespace, entry.code)), 'Claim')
  seen(identifiers.map(identifier => namespacedCode(identifier.namespace, claimedCode(identifier))), 'Claim')
  for (const line of directory.unread ?? []) problems.push(`Unknown .id entry: ${line}`)
  return problems
}

export type CodeRecord = { key: string; code: string; namespace?: string; pattern?: string }

export function recordHealth(directory: Directory, records: CodeRecord[], released: CodeRecord[] = []): string[] {
  const problems: string[] = []
  const owners = new Map<string, string>()
  const before = new Map(released.map(record => [record.key, record]))
  for (const { key, code, namespace, pattern } of records) {
    const qualified = namespacedCode(namespace, code)
    if (!parseCode(code)) problems.push(`${key}: ${code} is not a code`)
    else if (pattern && taxonomyOf(directory, code)?.pattern.replace(/\s/g, '') !== pattern.replace(/\s/g, '')) problems.push(`${key}: ${code} does not fit ${pattern}`)
    if (namespace && !directory.namespaces.some(entry => entry.shorthand === namespace)) problems.push(`${key}: namespace ${namespace} is not in .id`)
    if (owners.has(qualified)) problems.push(`${key}: ${qualified} already belongs to ${owners.get(qualified)}`)
    owners.set(qualified, key)
    const old = before.get(key)
    if (old && (old.code !== code || (old.namespace ?? '') !== (namespace ?? ''))) problems.push(`${key}: released as ${namespacedCode(old.namespace, old.code)}, now ${qualified}; a code never changes`)
  }
  return problems
}

const QUOTED_CODE = /(['"`])([A-Z]{2}) ([A-Za-z0-9]{6}(?:-[A-Za-z0-9]{6})*)\1/g

export function hardcodedCodes(files: Record<string, string>): { path: string; line: number; code: string }[] {
  return Object.entries(files).flatMap(([path, text]) => [...text.matchAll(QUOTED_CODE)]
    .filter(match => match[3].split(JUNCTION_SEPARATOR).every(part => parseCode(part)))
    .map(match => ({ path, line: text.slice(0, match.index).split('\n').length, code: namespacedCode(match[2], match[3]) })))
}

function claimOf(directory: Directory, namespace: string, code: string): Claim | undefined {
  const identifiers = (directory.identifiers ?? []).filter(entry => entry.namespace === namespace)
  return (directory.allocations ?? []).find(entry => entry.namespace === namespace && entry.code === code)
    ?? identifiers.find(entry => claimedCode(entry) === code) ?? identifiers.find(entry => entry.chain[0] === code)
    ?? (directory.aliases ?? []).find(entry => entry.namespace === namespace && entry.code === code)
}

const claimedIn = (directory: Directory, namespace: string) => [...new Set([
  ...(directory.allocations ?? []).filter(entry => entry.namespace === namespace).map(entry => entry.code),
  ...(directory.identifiers ?? []).filter(entry => entry.namespace === namespace).flatMap(entry => [entry.chain[0], claimedCode(entry)]),
  ...(directory.aliases ?? []).filter(entry => entry.namespace === namespace).map(entry => entry.code),
])]

const LOOKS_LIKE: Record<string, string> = { O: '0', o: '0', I: '1', l: '1', i: '1', '0': 'Oo', '1': 'lI' }
const SLOT: Record<string, RegExp> = { N: /[0-9]/, L: /[A-Za-z]/, O: /[A-Z]/, P: /[A-Z]/ }
const repairs = (mask: string, id: string) => [...mask].reduce((codes, slot, index) => codes.flatMap(code => (slot === 'X' ? [id[index]] : [id[index], ...(LOOKS_LIKE[id[index]] ?? '')])
  .filter(char => SLOT[slot]?.test(char) ?? (slot === 'X' || char === slot)).map(char => code + char)), ['']).filter(code => code !== id)
const oneOff = (a: string, b: string): NearMatch['how'] | null => {
  const differ = [...a].flatMap((char, index) => char === b[index] ? [] : [index])
  return differ.length === 1 ? 'typo' : differ.length === 2 && differ[1] === differ[0] + 1 && a[differ[0]] === b[differ[1]] && a[differ[1]] === b[differ[0]] ? 'swap' : null
}

function nearMatches(directory: Directory, namespace: string, id: string, check?: string): NearMatch[] {
  const claimed = claimedIn(directory, namespace), held = new Set(claimed)
  if (!claimed.length) return []
  const masks = [...directory.taxonomies.map(taxonomy => taxonomy.pattern.replace(/\s/g, '')), ...SHAPES.slice(0, 4)]
  const found: NearMatch[] = [
    ...masks.flatMap(mask => repairs(mask, id).filter(code => check || held.has(code)).map(code => ({ code, how: 'look-alike' as const }))),
    ...claimed.filter(code => code !== id && foldCode(code) === foldCode(id)).map(code => ({ code, how: code.toLowerCase() === id.toLowerCase() ? 'case' as const : 'look-alike' as const })),
    ...claimed.flatMap(code => { const how = oneOff(code, id); return how ? [{ code, how }] : [] }),
  ]
  return found.filter((entry, index) => found.findIndex(other => other.code === entry.code) === index && (!check || checkCharacter(namespace, entry.code) === check))
    .slice(0, 5).map(entry => { const claim = claimOf(directory, namespace, entry.code); return claim ? { ...entry, claim } : entry })
}

export function resolveCode(directory: Directory, value: string): Resolved[] {
  const { namespace, code } = splitNamespaced(value)
  const written = WRITTEN.test(code) ? code : undefined
  const check = written && (namespace ? (parseCheckedCode(namespace, written) ? 'passed' : 'failed') : 'needs namespace')
  const single = !code.includes(JUNCTION_SEPARATOR)
  return code.split(JUNCTION_SEPARATOR).map(part => {
    const id = check === 'passed' || check === 'failed' ? part.slice(0, 6) : part
    const shape = parseCode(id)?.shape ?? null, space = namespaceOf(directory, id, namespace), here = (directory.aliases ?? []).filter(alias => alias.namespace === space?.shorthand)
    const alias = here.find(entry => entry.code === id), aliases = here.filter(entry => entry.of === id)
    const claim = single && shape && space ? claimOf(directory, space.shorthand, id) : undefined
    const near = single && shape && space && (!claim || check === 'failed') ? nearMatches(directory, space.shorthand, id, check === 'passed' || check === 'failed' ? written![6] : undefined) : []
    return { id, shape, namespace: space, taxonomy: shape ? taxonomyOf(directory, id) : undefined, ...(alias && { alias }), ...(aliases.length ? { aliases } : {}), ...(written && { written }), ...(check && { check }), ...(claim && { claim }), ...(near.length ? { near } : {}) }
  })
}

const shapeName = (directory: Directory, shape: CodeShape) => directory.shapes[shape] ? `${shape} · ${directory.shapes[shape]}` : shape
const claimText = (claim: Claim) => 'key' in claim ? `key ${claim.key}` : 'chain' in claim ? `chain ${junctionOf(claim)} · ${claim.name}` : `alias of ${claim.of} · ${claim.name}`
const recordOf = (directory: Directory, alias: Alias) => { const record = claimOf(directory, alias.namespace, alias.of); return record ? [`  record     ${claimText(record)}`] : [] }
const nearLines = (near: NearMatch[] = []) => near.map(({ code, claim }) => `  did you mean ${code}${claim ? ` · ${claimText(claim)}` : ''}`)

export function describeResolved(directory: Directory, resolved: Resolved[]): string {
  return resolved.map(({ id, shape, namespace, taxonomy, alias, aliases, written, check, claim, near }) => (check === 'failed' ? [
    `${written}  check failed: a character is wrong, or the code belongs to another namespace`,
    ...nearLines(near),
  ] : [
    `${id}${shape ? '' : '  not a code'}`,
    ...(shape ? [`  shape      ${shapeName(directory, shape)}`] : []),
    ...(taxonomy ? [`  taxonomy   ${taxonomy.shorthand} · ${taxonomy.name}`] : []),
    ...(namespace ? [`  namespace  ${namespace.shorthand} · ${namespace.name}`] : []),
    ...(alias ? [`  alias of   ${alias.of} · ${alias.name}`] : []),
    ...(aliases ? [`  aliases    ${aliases.map(entry => entry.code).join(' ')}`] : []),
    ...(claim && 'of' in claim ? recordOf(directory, claim) : claim ? [`  claimed    ${claimText(claim)}`] : []),
    ...(check === 'passed' ? [`  check      ${written} passes`] : check ? [`  check      needs the namespace, as in NS ${id}`] : []),
    ...nearLines(near),
  ]).join('\n')).join('\n\n')
}

export function describeDirectory(directory: Directory, problems: string[] = directoryHealth(directory)): string {
  const identifiers = directory.identifiers ?? [], aliases = directory.aliases ?? []
  return [
    'Structure',
    '',
    ...SHAPES.map(shape => `${shape}  ${directory.shapes[shape] ?? ''}`.trimEnd()),
    '',
    ...directory.namespaces.map(({ shorthand, name }) => `${shorthand}      ${name}`),
    '',
    ...directory.taxonomies.map(({ pattern, name }) => `${pattern}  ${name}`),
    '',
    ...(identifiers.length ? ['Identifiers', '', ...identifiers.map(identifier => `${identifier.namespace} ${junctionOf(identifier)}  ${identifier.name}`), ''] : []),
    ...(aliases.length ? ['Aliases', '', ...aliases.map(({ namespace, code, of, name }) => `${namespace} ${code} ${of}  ${name}`), ''] : []),
    problems.length ? `${problems.length} problem${problems.length === 1 ? '' : 's'}: see health` : 'healthy',
  ].join('\n')
}
