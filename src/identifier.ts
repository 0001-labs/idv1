import { blockedCodeLetters, blockedLLLLNNCode } from './util/blockedWords'

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
export const CAPITALS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
export const DIGITS = '0123456789'
export const ALPHABET = DIGITS + LETTERS

export const LLNNNN_CODE = /^[A-Za-z]{2}[0-9]{4}(?![\s\S])/
export const NNLLLL_CODE = /^[0-9]{2}[A-Za-z]{4}(?![\s\S])/
export const LLLLNN_CODE = /^[A-Za-z]{4}[0-9]{2}(?![\s\S])/
export const LLNNXX_CODE = /^[A-Za-z]{2}[0-9]{2}(?:[A-Za-z][A-Za-z0-9]|[0-9][A-Za-z])(?![\s\S])/
export const ANY_CODE = /^[A-Za-z0-9]{6}(?![\s\S])/
export const XXXXXX_CODE = new RegExp(`^(?!${[LLNNNN_CODE, NNLLLL_CODE, LLLLNN_CODE, LLNNXX_CODE].map(pattern => pattern.source.slice(1)).join('|')})[A-Za-z0-9]{6}(?![\\s\\S])`)

export type CodeShape = 'LLNNNN' | 'NNLLLL' | 'LLLLNN' | 'LLNNXX' | 'XXXXXX'
declare const idBrand: unique symbol
export type Id<K extends CodeShape = CodeShape> = string & { readonly [idBrand]: K }
export type LLNNNNId = Id<'LLNNNN'>
export type NNLLLLId = Id<'NNLLLL'>
export type LLLLNNId = Id<'LLLLNN'>
export type LLNNXXId = Id<'LLNNXX'>
export type XXXXXXId = Id<'XXXXXX'>
export type ParsedCode = { [K in CodeShape]: { shape: K; id: Id<K> } }[CodeShape]

export const CODE_PATTERN = { LLNNNN: LLNNNN_CODE, NNLLLL: NNLLLL_CODE, LLLLNN: LLLLNN_CODE, LLNNXX: LLNNXX_CODE, XXXXXX: XXXXXX_CODE } as const

export function parseCode(value: unknown): ParsedCode | null {
  if (typeof value !== 'string' || !ANY_CODE.test(value)) return null
  for (const shape of ['LLNNNN', 'NNLLLL', 'LLLLNN', 'LLNNXX'] as const) {
    if (CODE_PATTERN[shape].test(value)) return { shape, id: value } as ParsedCode
  }
  return { shape: 'XXXXXX', id: value as XXXXXXId }
}

export const codeShape = (value: unknown): CodeShape | null => parseCode(value)?.shape ?? null
export const isCodeOf = <K extends CodeShape>(shape: K, value: unknown): value is Id<K> => codeShape(value) === shape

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

export function codeCandidate<K extends CodeShape>(shape: K, options: { letters?: string | null; random?: Random } = {}): Id<K> {
  const random = options.random ?? secureRandom
  const prefix = options.letters ?? ''
  if (prefix && (!['LLNNNN', 'LLLLNN'].includes(shape) || !/^[A-Za-z]{2}(?![\s\S])/.test(prefix))) {
    throw new Error('A prefix must be exactly two ASCII letters for LLNNNN or LLLLNN.')
  }
  for (let attempt = 0; attempt < 1000; attempt++) {
    let candidate: string
    switch (shape) {
      case 'LLNNNN': candidate = (prefix || draw(LETTERS, 2, random)) + draw(DIGITS, 4, random); break
      case 'NNLLLL': candidate = draw(DIGITS, 2, random) + draw(LETTERS, 4, random); break
      case 'LLLLNN': candidate = (prefix || draw(LETTERS, 2, random)) + draw(LETTERS, 2, random) + draw(DIGITS, 2, random); break
      case 'LLNNXX': candidate = draw(LETTERS, 2, random) + draw(DIGITS, 2, random) + draw(ALPHABET, 2, random); break
      case 'XXXXXX': candidate = draw(ALPHABET, 6, random); break
      default: throw new Error('Unknown IDv1 shape.')
    }
    const parsed = parseCode(candidate)
    if (parsed?.shape === shape && !(shape === 'LLLLNN' ? blockedLLLLNNCode(candidate) : blockedCodeLetters(candidate))) return parsed.id as Id<K>
  }
  throw new Error(`No ${shape} code could be drawn.`)
}


const SLOTS: Record<string, string> = { L: LETTERS, N: DIGITS, X: ALPHABET, O: CAPITALS, P: CAPITALS }
export type MintOptions = { taken?: (code: string) => boolean; random?: Random; at?: Record<number, string> }

export function mintCode(pattern: string, options: MintOptions = {}): string {
  const random = options.random ?? secureRandom
  const slots = pattern.replace(/\s/g, '')
  const shape = parseCode(slots.replace(/N/g, '1').replace(/[LXOP]/g, 'a'))?.shape
  if (slots.length !== 6 || !shape) throw new Error(`${pattern} is not a six-character pattern.`)
  for (let attempt = 0; attempt < 1000; attempt++) {
    const candidate = [...slots].map((slot, index) => options.at?.[index] ?? (SLOTS[slot] ? pick(SLOTS[slot], random) : slot)).join('')
    if (parseCode(candidate)?.shape === shape && !(shape === 'LLLLNN' ? blockedLLLLNNCode(candidate) : blockedCodeLetters(candidate)) && !options.taken?.(candidate)) return candidate
  }
  throw new Error(`No unused ${pattern} code could be drawn.`)
}

export function backfillCodes<T>(rows: readonly T[], pattern: string, options: Omit<MintOptions, 'at'> & { at?: (row: T) => Record<number, string> | undefined } = {}): [T, string][] {
  const minted = new Set<string>()
  return rows.map(row => {
    const code = mintCode(pattern, { random: options.random, at: options.at?.(row), taken: code => minted.has(code) || !!options.taken?.(code) })
    minted.add(code)
    return [row, code]
  })
}

export function caseVariantsLLNNNN(code: string): string[] {
  const [first, second] = [code[0], code[1]].map(letter => [...new Set([letter.toUpperCase(), letter.toLowerCase()])])
  return first.flatMap(a => second.map(b => a + b + code.slice(2)))
}

export const JUNCTION_SEPARATOR = '-'

export function junction(...codes: string[]): string {
  if (codes.length < 2) throw new Error('A junction joins two codes or more.')
  for (const code of codes) if (!codeShape(code)) throw new Error(`${code} is no IDv1 code.`)
  return codes.join(JUNCTION_SEPARATOR)
}

export function junctionParts(value: string): { code: string; shape: CodeShape }[] | null {
  const codes = value.split(JUNCTION_SEPARATOR)
  if (codes.length < 2) return null
  const parts = codes.map(code => ({ code, shape: codeShape(code) }))
  return parts.every((part): part is { code: string; shape: CodeShape } => part.shape !== null) ? parts : null
}

export const isJunction = (value: string): boolean => junctionParts(value) !== null
