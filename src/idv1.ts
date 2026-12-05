import { JUNCTION_SEPARATOR, parseCode, type CodeShape } from './identifier'
import { blockedCodeLetters, blockedLLLLNNCode } from './util/blockedWords'
import { namespaceHealth, namespaceOf, type Namespace } from './namespace'
import { taxonomyHealth, taxonomyOf, type Taxonomy } from './taxonomy'

export type Part = { id: string; shape: CodeShape; name: string; path: string | null }
export type ShapeNames = Partial<Record<CodeShape, string>>
export type Directory = { shapes?: ShapeNames; namespaces: Namespace[]; taxonomies: Taxonomy[]; parts: Part[]; facts: string[] }
export type Resolved = { id: string; shape: CodeShape | null; namespace?: Namespace; taxonomy?: Taxonomy; part?: Part; facts: string[] }

const SHAPES: CodeShape[] = ['LLNNNN', 'NNLLLL', 'LLLLNN', 'LLNNXX', 'XXXXXX']
const list = <T>(value: unknown): T[] => (Array.isArray(value) ? value : []) as T[]

const SECTIONS = ['namespaces', 'taxonomies', 'ids', 'facts'] as const
export const patternShape = (pattern: string) => parseCode(pattern.replace(/N/g, '1').replace(/[LXOP]/g, 'a'))?.shape ?? null

export function readDirectory(text: string): Directory {
  if (text.trimStart().startsWith('{')) {
    const value = JSON.parse(text) as Partial<Directory>
    return { shapes: value.shapes ?? {}, namespaces: list(value.namespaces), taxonomies: list(value.taxonomies), parts: list(value.parts), facts: list(value.facts) }
  }
  const directory: Directory = { shapes: {}, namespaces: [], taxonomies: [], parts: [], facts: [] }
  let section = '', shapeLine = 0
  for (const line of text.split('\n').map(line => line.trim()).filter(line => line && !line.startsWith('#'))) {
    if ((SECTIONS as readonly string[]).includes(line)) { section = line; continue }
    const [key, ...rest] = line.split(' '), name = rest.join(' ')
    if (!section) { const shape = SHAPES[shapeLine++]; if (shape && line !== shape) directory.shapes![shape] = line }
    else if (section === 'namespaces') directory.namespaces.push({ shorthand: key, name })
    else if (section === 'taxonomies') directory.taxonomies.push({ shorthand: key.replace(/[^a-z]/g, ''), name, shape: patternShape(key)!, pattern: key })
    else if (section === 'ids') { const [label, path] = name.split(' @ '); directory.parts.push({ id: key, shape: parseCode(key)?.shape!, name: label, path: path ?? null }) }
    else if (section === 'facts') directory.facts.push(line)
  }
  return directory
}

export function writeDirectory(directory: Directory): string {
  const shapes = Object.keys(directory.shapes ?? {}).length ? SHAPES.map(shape => directory.shapes?.[shape] ?? shape).join('\n') + '\n\n' : ''
  return shapes + [
    ['namespaces', directory.namespaces.map(({ shorthand, name }) => `${shorthand} ${name}`)],
    ['taxonomies', directory.taxonomies.map(({ pattern, name }) => `${pattern.replace(/\s/g, '')} ${name}`)],
    ['ids', directory.parts.map(({ id, name, path }) => `${id} ${name}${path ? ` @ ${path}` : ''}`)],
    ['facts', directory.facts],
  ].filter(([, lines]) => lines.length).map(([section, lines]) => [section, ...lines].join('\n')).join('\n\n') + '\n'
}

export function directoryHealth(directory: Directory, exists: (path: string) => boolean = () => true): string[] {
  const problems: string[] = []
  for (const [shape, name] of Object.entries(directory.shapes ?? {})) if (!SHAPES.includes(shape as CodeShape) || typeof name !== 'string' || !name.trim()) problems.push(`Invalid shape name: ${shape}`)
  const seen = (values: string[], what: string) => values.forEach((value, index) => { if (values.indexOf(value) !== index) problems.push(`${what} ${value} is declared twice`) })
  problems.push(...namespaceHealth(directory.namespaces), ...taxonomyHealth(directory.taxonomies))
  seen(directory.namespaces.map(namespace => namespace.shorthand), 'Namespace')
  seen(directory.taxonomies.map(taxonomy => taxonomy.shorthand), 'Taxonomy')
  seen(directory.parts.map(part => part.id), 'Id')
  const ids = new Set(directory.parts.map(part => part.id))
  for (const part of directory.parts) {
    const shape = parseCode(part.id)?.shape
    if (shape !== part.shape) problems.push(`${part.id} reads as ${shape ?? 'no shape'}, not ${part.shape}`)
    else if (shape === 'LLLLNN' ? blockedLLLLNNCode(part.id) : blockedCodeLetters(part.id)) problems.push(`${part.id} uses blocked letters or digits`)
    if (!part.name) problems.push(`${part.id} has no name`)
    if (part.path && !exists(part.path)) problems.push(`${part.id}: ${part.path} is gone`)
  }
  for (const fact of directory.facts) {
    const [subject, relation, object, extra] = fact.split(' ')
    if (extra !== undefined || !/^r[A-Za-z]{5}$/.test(relation ?? '')) problems.push(`Not a fact: ${fact}`)
    else for (const id of [subject, object]) if (!ids.has(id)) problems.push(`Unknown id ${id} in: ${fact}`)
  }
  return problems
}

export function resolveCode(directory: Directory, value: string): Resolved[] {
  const qualified = /^-([A-Z]{2})-(.+)$/.exec(value)
  const ids = (qualified ? qualified[2] : value).split(JUNCTION_SEPARATOR)
  return ids.map(id => {
    const shape = parseCode(id)?.shape ?? null
    const namespace = namespaceOf(directory, id, qualified?.[1])
    const facts = directory.facts.filter(fact => { const [subject, , object] = fact.split(' '); return subject === id || object === id })
    return { id, shape, namespace, taxonomy: shape ? taxonomyOf(directory, id) : undefined, part: directory.parts.find(part => part.id === id), facts }
  })
}

const nameOf = (directory: Directory, id: string) => directory.parts.find(part => part.id === id)?.name ?? id
const readFact = (directory: Directory, fact: string) => { const [subject, relation, object] = fact.split(' '); return `${subject} ${relation} ${object}  ${nameOf(directory, subject)} → ${nameOf(directory, object)}` }

export function describeResolved(directory: Directory, resolved: Resolved[]): string {
  return resolved.map(({ id, shape, namespace, taxonomy, part, facts }) => [
    `${id}  ${part?.name ?? (shape ? 'not in .id' : 'not a code')}`,
    `  shape      ${shape ?? '—'}`,
    ...(taxonomy ? [`  taxonomy   ${taxonomy.shorthand} · ${taxonomy.name}`] : []),
    ...(namespace ? [`  namespace  ${namespace.shorthand} · ${namespace.name}`] : []),
    ...(part?.path ? [`  path       ${part.path}`] : []),
    ...facts.map(fact => `  fact       ${readFact(directory, fact)}`),
  ].join('\n')).join('\n\n')
}

export function describeStatus(directory: Directory, problems: string[]): string {
  const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
  const shapes = SHAPES.map(shape => [shape, directory.parts.filter(part => part.shape === shape).length] as const).filter(([, n]) => n)
  return [
    `${count(directory.parts.length, 'part')} · ${count(directory.facts.length, 'fact')} · ${count(directory.namespaces.length, 'namespace')} · ${count(directory.taxonomies.length, 'taxonomy', 'taxonomies')}`,
    problems.length ? `${count(problems.length, 'problem')}: run idv1 health` : 'healthy',
    '',
    ...shapes.map(([shape, n]) => `  ${shape.padEnd(9)}${n}  ${directory.shapes?.[shape] ?? shape}`),
    ...directory.taxonomies.map(taxonomy => `  ${taxonomy.shorthand.padEnd(9)}${directory.parts.filter(part => taxonomyOf(directory, part.id) === taxonomy).length}  ${taxonomy.name}`),
  ].join('\n')
}

export function describeDirectory(directory: Directory): string {
  const contains = directory.facts.map(fact => fact.split(' ')).filter(([, relation]) => relation === 'rHasPt')
  const children = (id: string) => contains.filter(([subject]) => subject === id).map(([, , object]) => object)
  const roots = directory.parts.filter(part => !contains.some(([, , object]) => object === part.id))
  const line = (part: Part | undefined, id: string, depth: number) => `${'  '.repeat(depth)}${id}  ${part?.name ?? '?'}${part && taxonomyOf(directory, id) ? `  (${taxonomyOf(directory, id)!.name})` : ''}${part?.path ? `  ${part.path}` : ''}`
  const tree = (id: string, depth: number, trail: Set<string>): string[] => trail.has(id) ? [] : [line(directory.parts.find(part => part.id === id), id, depth), ...children(id).flatMap(child => tree(child, depth + 1, new Set([...trail, id])))]
  return [
    'Shapes',
    ...SHAPES.map(shape => `  ${shape}  ${directory.shapes?.[shape] ?? shape}`),
    '',
    'Namespaces',
    ...directory.namespaces.map(({ shorthand, name }) => `  ${shorthand}  ${name}`),
    '',
    'Taxonomies',
    ...directory.taxonomies.map(({ shorthand, name, shape, pattern }) => `  ${shorthand}  ${name}  ${shape} ${pattern}`),
    '',
    'Parts',
    ...roots.flatMap(part => tree(part.id, 1, new Set())),
    '',
    'Facts',
    ...directory.facts.filter(fact => fact.split(' ')[1] !== 'rHasPt').map(fact => `  ${readFact(directory, fact)}`),
  ].join('\n')
}

export function runDirectoryCommand(command: string | undefined, args: string[], text: string, exists?: (path: string) => boolean): { code: number; out: string } {
  const directory = readDirectory(text)
  const problems = directoryHealth(directory, exists)
  switch (command) {
    case 'health': return { code: problems.length ? 1 : 0, out: problems.length ? problems.join('\n') : 'healthy' }
    case 'status': return { code: 0, out: describeStatus(directory, problems) }
    case 'resolve': return args.length ? { code: 0, out: args.map(value => describeResolved(directory, resolveCode(directory, value))).join('\n\n') } : { code: 2, out: 'idv1 resolve <id | junction | -NS-id>' }
    case 'directory': case undefined: return { code: 0, out: describeDirectory(directory) }
    default: return { code: 2, out: 'idv1 directory | status | health | resolve <id>' }
  }
}
