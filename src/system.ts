import type { Directory } from './idv1'

export type SystemEntry = { path: string[]; name: string }
export type Catalogues = (namespace: string) => Directory | undefined

export function* walkSystem(master: Directory, catalogues: Catalogues, problems: string[] = []): Generator<SystemEntry> {
  const [own] = master.namespaces
  if (!own) return
  const entries: SystemEntry[] = [{ path: [own.shorthand], name: own.name }]
  yield entries[0]
  for (const { path } of entries) {
    const at = path[path.length - 1], directory = path.length === 1 ? master : catalogues(at)
    for (const { shorthand, name } of directory?.namespaces.slice(1) ?? []) {
      const first = entries.find(entry => entry.path[entry.path.length - 1] === shorthand)
      if (!first) { const entry = { path: [...path, shorthand], name }; entries.push(entry); yield entry }
      else if (first.path.length === path.length + 1 && first.path[path.length - 1] !== at) problems.push(`Namespace ${shorthand} is listed by ${first.path[path.length - 1]} and ${at} at the same depth; list it in one of them or in their parent`)
    }
  }
}

export function systemPath(master: Directory, catalogues: Catalogues, namespace: string): string[] | null {
  for (const { path } of walkSystem(master, catalogues)) if (path[path.length - 1] === namespace) return path
  return null
}

export function systemTree(master: Directory, catalogues: Catalogues): { entries: SystemEntry[]; problems: string[] } {
  const problems: string[] = [], entries = [...walkSystem(master, catalogues, problems)]
  return { entries: entries.sort((a, b) => a.path.join(' ') < b.path.join(' ') ? -1 : 1), problems }
}
