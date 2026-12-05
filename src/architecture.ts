import { parseCode, type CodeKind } from './shapes'
import { blockedCodeLetters, blockedProjectCode } from './words'
import { JUNCTION_SEPARATOR } from './junction'

export type Namespace = { shorthand: string; name: string }
export type Taxonomy = { shorthand: string; name: string; shape: CodeKind; pattern: string }
export type Part = { id: string; shape: CodeKind; name: string; path: string | null }
export type Architecture = { namespaces: Namespace[]; taxonomies: Taxonomy[]; parts: Part[]; facts: string[] }
export type Resolved = { id: string; shape: CodeKind | null; namespace?: Namespace; taxonomy?: Taxonomy; part?: Part; facts: string[] }

const SHAPES: CodeKind[] = ['account', 'list', 'project', 'item', 'event']
const list = <T>(value: unknown): T[] => (Array.isArray(value) ? value : []) as T[]

export function readArchitecture(text: string): Architecture {
  const value = JSON.parse(text) as Partial<Architecture>
  return { namespaces: list(value.namespaces), taxonomies: list(value.taxonomies), parts: list(value.parts), facts: list(value.facts) }
}

export function taxonomyOf(architecture: Architecture, id: string): Taxonomy | undefined {
  const shape = parseCode(id)?.kind
  return architecture.taxonomies.find(taxonomy => {
    const at = taxonomy.pattern.replace(/\s/g, '').indexOf(taxonomy.shorthand)
    return taxonomy.shape === shape && at >= 0 && id.slice(at, at + 2) === taxonomy.shorthand
  })
}

export function architectureHealth(architecture: Architecture, exists: (path: string) => boolean = () => true): string[] {
  const problems: string[] = []
  const seen = (values: string[], what: string) => values.forEach((value, index) => { if (values.indexOf(value) !== index) problems.push(`${what} ${value} is declared twice`) })
  for (const { shorthand, name } of architecture.namespaces) {
    if (!/^[A-Z]{2}$/.test(shorthand)) problems.push(`Namespace ${shorthand} is not two capitals`)
    if (!name) problems.push(`Namespace ${shorthand} has no name`)
  }
  for (const { shorthand, name, shape, pattern } of architecture.taxonomies) {
    if (!/^[a-z]{2}$/.test(shorthand)) problems.push(`Taxonomy ${shorthand} is not two small letters`)
    if (!name) problems.push(`Taxonomy ${shorthand} has no name`)
    if (!SHAPES.includes(shape)) problems.push(`Taxonomy ${shorthand} has no shape`)
    const compact = String(pattern ?? '').replace(/\s/g, '')
    if (compact.length !== 6 || !compact.includes(shorthand)) problems.push(`Taxonomy ${shorthand} has no six-character pattern holding ${shorthand}`)
  }
  seen(architecture.namespaces.map(namespace => namespace.shorthand), 'Namespace')
  seen(architecture.taxonomies.map(taxonomy => taxonomy.shorthand), 'Taxonomy')
  seen(architecture.parts.map(part => part.id), 'Id')
  const ids = new Set(architecture.parts.map(part => part.id))
  for (const part of architecture.parts) {
    const shape = parseCode(part.id)?.kind
    if (shape !== part.shape) problems.push(`${part.id} reads as ${shape ?? 'no shape'}, not ${part.shape}`)
    else if (shape === 'project' ? blockedProjectCode(part.id) : blockedCodeLetters(part.id)) problems.push(`${part.id} uses blocked letters or digits`)
    if (!part.name) problems.push(`${part.id} has no name`)
    if (part.path && !exists(part.path)) problems.push(`${part.id}: ${part.path} is gone`)
  }
  for (const fact of architecture.facts) {
    const [subject, relation, object, extra] = fact.split(' ')
    if (extra !== undefined || !/^r[A-Za-z]{5}$/.test(relation ?? '')) problems.push(`Not a fact: ${fact}`)
    else for (const id of [subject, object]) if (!ids.has(id)) problems.push(`Unknown id ${id} in: ${fact}`)
  }
  return problems
}

export function resolveCode(architecture: Architecture, value: string): Resolved[] {
  const qualified = /^-([A-Z]{2})-(.+)$/.exec(value)
  const ids = (qualified ? qualified[2] : value).split(JUNCTION_SEPARATOR)
  return ids.map(id => {
    const shape = parseCode(id)?.kind ?? null
    const shorthand = qualified?.[1] ?? (shape === 'project' ? id.slice(0, 2) : undefined)
    const namespace = architecture.namespaces.find(namespace => namespace.shorthand === shorthand) ?? (architecture.namespaces.length === 1 ? architecture.namespaces[0] : undefined)
    const facts = architecture.facts.filter(fact => { const [subject, , object] = fact.split(' '); return subject === id || object === id })
    return { id, shape, namespace, taxonomy: shape ? taxonomyOf(architecture, id) : undefined, part: architecture.parts.find(part => part.id === id), facts }
  })
}

const nameOf = (architecture: Architecture, id: string) => architecture.parts.find(part => part.id === id)?.name ?? id
const readFact = (architecture: Architecture, fact: string) => { const [subject, relation, object] = fact.split(' '); return `${subject} ${relation} ${object}  ${nameOf(architecture, subject)} → ${nameOf(architecture, object)}` }

export function describeResolved(architecture: Architecture, resolved: Resolved[]): string {
  return resolved.map(({ id, shape, namespace, taxonomy, part, facts }) => [
    `${id}  ${part?.name ?? (shape ? 'not in .id' : 'not a code')}`,
    `  shape      ${shape ?? '—'}`,
    ...(taxonomy ? [`  taxonomy   ${taxonomy.shorthand} · ${taxonomy.name}`] : []),
    ...(namespace ? [`  namespace  ${namespace.shorthand} · ${namespace.name}`] : []),
    ...(part?.path ? [`  path       ${part.path}`] : []),
    ...facts.map(fact => `  fact       ${readFact(architecture, fact)}`),
  ].join('\n')).join('\n\n')
}

export function describeStatus(architecture: Architecture, problems: string[]): string {
  const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
  const shapes = SHAPES.map(shape => [shape, architecture.parts.filter(part => part.shape === shape).length] as const).filter(([, n]) => n)
  return [
    `${count(architecture.parts.length, 'part')} · ${count(architecture.facts.length, 'fact')} · ${count(architecture.namespaces.length, 'namespace')} · ${count(architecture.taxonomies.length, 'taxonomy', 'taxonomies')}`,
    problems.length ? `${count(problems.length, 'problem')}: run idv1 health` : 'healthy',
    '',
    ...shapes.map(([shape, n]) => `  ${shape.padEnd(9)}${n}`),
    ...architecture.taxonomies.map(taxonomy => `  ${taxonomy.shorthand.padEnd(9)}${architecture.parts.filter(part => taxonomyOf(architecture, part.id) === taxonomy).length}  ${taxonomy.name}`),
  ].join('\n')
}

export function describeArchitecture(architecture: Architecture): string {
  const contains = architecture.facts.map(fact => fact.split(' ')).filter(([, relation]) => relation === 'rHasPt')
  const children = (id: string) => contains.filter(([subject]) => subject === id).map(([, , object]) => object)
  const roots = architecture.parts.filter(part => !contains.some(([, , object]) => object === part.id))
  const line = (part: Part | undefined, id: string, depth: number) => `${'  '.repeat(depth)}${id}  ${part?.name ?? '?'}${part && taxonomyOf(architecture, id) ? `  (${taxonomyOf(architecture, id)!.name})` : ''}${part?.path ? `  ${part.path}` : ''}`
  const tree = (id: string, depth: number, trail: Set<string>): string[] => trail.has(id) ? [] : [line(architecture.parts.find(part => part.id === id), id, depth), ...children(id).flatMap(child => tree(child, depth + 1, new Set([...trail, id])))]
  return [
    'Namespaces',
    ...architecture.namespaces.map(({ shorthand, name }) => `  ${shorthand}  ${name}`),
    '',
    'Taxonomies',
    ...architecture.taxonomies.map(({ shorthand, name, shape, pattern }) => `  ${shorthand}  ${name}  ${shape} ${pattern}`),
    '',
    'Parts',
    ...roots.flatMap(part => tree(part.id, 1, new Set())),
    '',
    'Facts',
    ...architecture.facts.filter(fact => fact.split(' ')[1] !== 'rHasPt').map(fact => `  ${readFact(architecture, fact)}`),
  ].join('\n')
}

export function runArchitectureCommand(command: string | undefined, args: string[], text: string, exists?: (path: string) => boolean): { code: number; out: string } {
  const architecture = readArchitecture(text)
  const problems = architectureHealth(architecture, exists)
  switch (command) {
    case 'health': return { code: problems.length ? 1 : 0, out: problems.length ? problems.join('\n') : 'healthy' }
    case 'status': return { code: 0, out: describeStatus(architecture, problems) }
    case 'resolve': return args.length ? { code: 0, out: args.map(value => describeResolved(architecture, resolveCode(architecture, value))).join('\n\n') } : { code: 2, out: 'idv1 resolve <id | junction | -NS-id>' }
    case 'architecture': case undefined: return { code: 0, out: describeArchitecture(architecture) }
    default: return { code: 2, out: 'idv1 architecture | status | health | resolve <id>' }
  }
}
