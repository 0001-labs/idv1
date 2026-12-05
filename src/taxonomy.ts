import { CODE_PATTERN, parseCode, type CodeShape } from './identifier'

export type Taxonomy = { shorthand: string; name: string; shape: CodeShape; pattern: string }

export function taxonomyOf(directory: { taxonomies: Taxonomy[] }, id: string): Taxonomy | undefined {
  const shape = parseCode(id)?.shape
  return directory.taxonomies.find(taxonomy => {
    const at = taxonomy.pattern.replace(/\s/g, '').indexOf(taxonomy.shorthand)
    return taxonomy.shape === shape && at >= 0 && id.slice(at, at + 2) === taxonomy.shorthand
  })
}

export function taxonomyHealth(taxonomies: Taxonomy[]): string[] {
  const problems: string[] = []
  for (const { shorthand, name, shape, pattern } of taxonomies) {
    if (!/^[a-z]{2}$/.test(shorthand)) problems.push(`Taxonomy ${shorthand} is not two small letters`)
    if (!name) problems.push(`Taxonomy ${shorthand} has no name`)
    if (!Object.keys(CODE_PATTERN).includes(shape)) problems.push(`Taxonomy ${shorthand} has no shape`)
    const compact = String(pattern ?? '').replace(/\s/g, '')
    if (compact.length !== 6 || !compact.includes(shorthand)) problems.push(`Taxonomy ${shorthand} has no six-character pattern holding ${shorthand}`)
  }
  return problems
}
