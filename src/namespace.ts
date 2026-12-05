import { parseCode } from './identifier'

export type Namespace = { shorthand: string; name: string }

export function namespaceOf({ namespaces }: { namespaces: Namespace[] }, id: string, qualified?: string): Namespace | undefined {
  const shorthand = qualified ?? (parseCode(id)?.shape === 'LLLLNN' ? id.slice(0, 2) : undefined)
  return namespaces.find(namespace => namespace.shorthand === shorthand) ?? (namespaces.length === 1 ? namespaces[0] : undefined)
}

export function namespaceHealth(namespaces: Namespace[]): string[] {
  const problems: string[] = []
  for (const { shorthand, name } of namespaces) {
    if (!/^[A-Z]{2}$/.test(shorthand)) problems.push(`Namespace ${shorthand} is not two capitals`)
    if (!name) problems.push(`Namespace ${shorthand} has no name`)
  }
  return problems
}
