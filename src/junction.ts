import { codeKind, type CodeKind } from './identifier'

export const JUNCTION_SEPARATOR = '-'

export function junction(...codes: string[]): string {
  if (codes.length < 2) throw new Error('A junction joins two codes or more.')
  for (const code of codes) if (!codeKind(code)) throw new Error(`${code} is no IDv1 code.`)
  return codes.join(JUNCTION_SEPARATOR)
}

export function junctionParts(value: string): { code: string; kind: CodeKind }[] | null {
  const codes = value.split(JUNCTION_SEPARATOR)
  if (codes.length < 2) return null
  const parts = codes.map(code => ({ code, kind: codeKind(code) }))
  return parts.every((part): part is { code: string; kind: CodeKind } => part.kind !== null) ? parts : null
}

export const isJunction = (value: string): boolean => junctionParts(value) !== null
