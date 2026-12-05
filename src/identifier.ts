import { blockedCodeLetters, blockedProjectCode } from './util/blockedWords'

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
export const CAPITALS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
export const DIGITS = '0123456789'
export const ALPHABET = DIGITS + LETTERS

export const ACCOUNT_CODE = /^[A-Za-z]{2}[0-9]{4}(?![\s\S])/
export const LIST_CODE = /^[0-9]{2}[A-Za-z]{4}(?![\s\S])/
export const PROJECT_CODE = /^[A-Za-z]{4}[0-9]{2}(?![\s\S])/
export const ITEM_CODE = /^[A-Za-z]{2}[0-9]{2}(?:[A-Za-z][A-Za-z0-9]|[0-9][A-Za-z])(?![\s\S])/
export const ANY_CODE = /^[A-Za-z0-9]{6}(?![\s\S])/
export const EVENT_CODE = new RegExp(`^(?!${[ACCOUNT_CODE, LIST_CODE, PROJECT_CODE, ITEM_CODE].map(pattern => pattern.source.slice(1)).join('|')})[A-Za-z0-9]{6}(?![\\s\\S])`)

export type CodeKind = 'account' | 'list' | 'project' | 'item' | 'event'
declare const idBrand: unique symbol
export type Id<K extends CodeKind = CodeKind> = string & { readonly [idBrand]: K }
export type AccountId = Id<'account'>
export type ListId = Id<'list'>
export type ProjectId = Id<'project'>
export type ItemId = Id<'item'>
export type EventId = Id<'event'>
export type ParsedCode = { [K in CodeKind]: { kind: K; id: Id<K> } }[CodeKind]

export const CODE_PATTERN = { account: ACCOUNT_CODE, list: LIST_CODE, project: PROJECT_CODE, item: ITEM_CODE, event: EVENT_CODE } as const

export function parseCode(value: unknown): ParsedCode | null {
  if (typeof value !== 'string' || !ANY_CODE.test(value)) return null
  for (const kind of ['account', 'list', 'project', 'item'] as const) {
    if (CODE_PATTERN[kind].test(value)) return { kind, id: value } as ParsedCode
  }
  return { kind: 'event', id: value as EventId }
}

export const codeKind = (value: unknown): CodeKind | null => parseCode(value)?.kind ?? null
export const isCodeOf = <K extends CodeKind>(kind: K, value: unknown): value is Id<K> => codeKind(value) === kind
export const isAccountCode = (value: unknown): value is AccountId => isCodeOf('account', value)
export const isListCode = (value: unknown): value is ListId => isCodeOf('list', value)
export const isProjectCode = (value: unknown): value is ProjectId => isCodeOf('project', value)
export const isItemCode = (value: unknown): value is ItemId => isCodeOf('item', value)
export const isEventCode = (value: unknown): value is EventId => isCodeOf('event', value)

export type Random = () => number

export function secureRandom(): number {
  const value = new Uint32Array(1)
  globalThis.crypto.getRandomValues(value)
  return value[0] / 2 ** 32
}

const pick = (chars: string, random: Random): string => {
  const value = random()
  if (!Number.isFinite(value) || value < 0 || value >= 1) throw new RangeError('Random values must be in [0, 1).')
  return chars[Math.floor(value * chars.length)]
}
const draw = (chars: string, count: number, random: Random) => Array.from({ length: count }, () => pick(chars, random)).join('')

const PLAIN: Record<string, string> = { ø: 'o', æ: 'a', œ: 'o', ß: 's', ð: 'd', þ: 't', ł: 'l', đ: 'd', ı: 'i' }

function latinLetters(value: string): string {
  return [...value.normalize('NFKD').toLowerCase()]
    .map(letter => PLAIN[letter] ?? letter)
    .join('')
    .replace(/[^a-z]/g, '')
}

export function nameLetters(name: string, email = ''): string | null {
  const words = name.trim().split(/\s+/)
  for (const source of [words[0] ?? '', name, email.split('@')[0] ?? '']) {
    const letters = latinLetters(source)
    if (letters.length >= 2) return letters[0].toUpperCase() + letters[1]
  }
  return null
}

export function codeCandidate<K extends CodeKind>(kind: K, options: { letters?: string | null; random?: Random } = {}): Id<K> {
  const random = options.random ?? secureRandom
  const prefix = options.letters ?? ''
  if (prefix && (!['account', 'project'].includes(kind) || !/^[A-Za-z]{2}(?![\s\S])/.test(prefix))) {
    throw new Error('A prefix must be exactly two ASCII letters for an Account or Project.')
  }
  for (let attempt = 0; attempt < 1000; attempt++) {
    let candidate: string
    switch (kind) {
      case 'account': candidate = (prefix || draw(LETTERS, 2, random)) + draw(DIGITS, 4, random); break
      case 'list': candidate = draw(DIGITS, 2, random) + draw(LETTERS, 4, random); break
      case 'project': candidate = (prefix || draw(LETTERS, 2, random)) + draw(LETTERS, 2, random) + draw(DIGITS, 2, random); break
      case 'item': candidate = draw(LETTERS, 2, random) + draw(DIGITS, 2, random) + draw(ALPHABET, 2, random); break
      case 'event': candidate = draw(ALPHABET, 6, random); break
      default: throw new Error('Unknown IDv1 shape.')
    }
    const parsed = parseCode(candidate)
    if (parsed?.kind === kind && !(kind === 'project' ? blockedProjectCode(candidate) : blockedCodeLetters(candidate))) return parsed.id as Id<K>
  }
  throw new Error(`No ${kind} code could be drawn.`)
}

export const accountCodeCandidate = (letters: string | null = null, random: Random = secureRandom): AccountId => codeCandidate('account', { letters, random })
export const listCodeCandidate = (random: Random = secureRandom): ListId => codeCandidate('list', { random })
export const projectCodeCandidate = (letters: string | null = null, random: Random = secureRandom): ProjectId => codeCandidate('project', { letters, random })
export const itemCodeCandidate = (random: Random = secureRandom): ItemId => codeCandidate('item', { random })
export const eventCodeCandidate = (random: Random = secureRandom): EventId => codeCandidate('event', { random })

export function accountCodeCaseVariants(code: string): string[] {
  const [first, second] = [code[0], code[1]].map(letter => [...new Set([letter.toUpperCase(), letter.toLowerCase()])])
  return first.flatMap(a => second.map(b => a + b + code.slice(2)))
}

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
