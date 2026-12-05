import { expect, expectTypeOf, test } from 'vite-plus/test'
import {
  ALPHABET, CODE_PATTERN, accountCodeCandidate, accountCodeCaseVariants, codeCandidate, codeKind,
  eventCodeCandidate, isAccountCode, isCodeOf, isEventCode, isItemCode, isListCode, isProjectCode,
  parseCode, projectCodeCandidate, secureRandom, type AccountId, type CodeKind, type EventId, type Id, type ProjectId,
} from '../src/identifier'
import { blockedCodeLetters, blockedProjectCode } from '../src/words'
import { ID_CAPACITY } from '../src/util/capacity'

const kinds = ['account', 'list', 'project', 'item', 'event'] as const
const fixtures = {
  account: ['Al4821', 'ag1204', 'AB1234', 'ab1234'],
  list: ['12ABCD', '79JeRd', '18vwIN'],
  project: ['ARbd42', 'AbCd12', 'tcGE42'],
  item: ['Ab12Cd', 'Ab12C3', 'Ab123d', 'co18Bu'],
  event: ['123456', 'abcdef', '1Syste', 'tcGE8q', '7Qer4m', 'a1B2c3'],
} satisfies Record<CodeKind, string[]>

function seededRandom() {
  let seed = 7
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
}

test('one parser partitions all five shapes without usage overlaps', () => {
  const predicates = [isAccountCode, isListCode, isProjectCode, isItemCode, isEventCode]
  for (const kind of kinds) {
    for (const value of fixtures[kind]) {
      expect(parseCode(value)).toEqual({ kind, id: value })
      expect(codeKind(value)).toBe(kind)
      expect(predicates.filter(check => check(value))).toHaveLength(1)
      expect(kinds.filter(other => CODE_PATTERN[other].test(value))).toEqual([kind])
    }
  }
  expect(isAccountCode('AbCd12')).toBe(false)
  expect(isItemCode('Ab1234')).toBe(false)
  expect(isProjectCode('1Syste')).toBe(false)
  expect(parseCode('Al4821')?.id).not.toBe(parseCode('al4821')?.id)
})

test('every letter/digit position family belongs to exactly one shape', () => {
  const counted = { account: 0, list: 0, project: 0, item: 0, event: 0 }
  for (let mask = 0; mask < 64; mask++) {
    const value = Array.from({ length: 6 }, (_, index) => mask & (1 << index) ? 'a' : '0').join('')
    const parsed = parseCode(value)
    expect(parsed).not.toBeNull()
    expect(kinds.filter(kind => CODE_PATTERN[kind].test(value))).toEqual([parsed!.kind])
    const letters = [...value].filter(character => character === 'a').length
    counted[parsed!.kind] += 52 ** letters * 10 ** (6 - letters)
  }
  expect(counted).toEqual({ account: ID_CAPACITY.accounts, list: ID_CAPACITY.lists, project: ID_CAPACITY.projects, item: ID_CAPACITY.items, event: ID_CAPACITY.events })
})

test('invalid boundaries never become fallback Events', () => {
  const invalid: unknown[] = ['', 'Ab12', 'Ab1234x', 'Ab-2Cd', 'Åb12Cd', 'Ａb1234', 'Ab1234\n', 'Ab1234\r', '123456\n', ' Al4821', 'Al4821 ', 'Al\u00004821', null, undefined, 123456, {}, ['Al4821']]
  for (const value of invalid) {
    expect(parseCode(value)).toBeNull()
    expect(codeKind(value)).toBeNull()
    for (const kind of kinds) expect(isCodeOf(kind, value)).toBe(false)
    if (typeof value === 'string') for (const kind of kinds) expect(CODE_PATTERN[kind].test(value)).toBe(false)
  }
})

test('branded IDs enter through parsing and generators, preserving shape narrowing', () => {
  expectTypeOf<string>().not.toExtend<Id>()
  expectTypeOf<AccountId>().not.toExtend<ProjectId>()
  expectTypeOf(codeCandidate('event')).toEqualTypeOf<EventId>()
  const parsed = parseCode('ARbd42')
  if (parsed?.kind === 'project') expectTypeOf(parsed.id).toEqualTypeOf<ProjectId>()
  const value: unknown = 'Al4821'
  if (isAccountCode(value)) expectTypeOf(value).toEqualTypeOf<AccountId>()
})

test('every generator returns its canonical shape with bounded word-filtered draws', () => {
  const random = seededRandom()
  for (const kind of kinds) {
    const seen = new Set<string>()
    for (let i = 0; i < 2000; i++) {
      const id = codeCandidate(kind, { random })
      expect(parseCode(id)).toEqual({ kind, id })
      expect(kind === 'project' ? blockedProjectCode(id) : blockedCodeLetters(id)).toBe(false)
      seen.add(id)
    }
    expect(seen.size).toBeGreaterThan(1990)
  }
  expect(accountCodeCandidate('Le', random)).toMatch(/^Le[0-9]{4}$/)
  expect(projectCodeCandidate('AR', random)).toMatch(/^AR[A-Za-z]{2}[0-9]{2}$/)
  expect(codeCandidate('list', { random })).toMatch(/[a-z]/)
  expect(isEventCode(eventCodeCandidate())).toBe(true)
})

test('malformed prefixes and random sources fail instead of minting invalid IDs or looping', () => {
  for (const prefix of ['A', 'AAAA', 'Åb', 'AR\n', 'A0']) {
    expect(() => accountCodeCandidate(prefix)).toThrow()
    expect(() => projectCodeCandidate(prefix)).toThrow()
  }
  for (const value of [-1, 1, NaN, Infinity]) expect(() => codeCandidate('item', { random: () => value })).toThrow(RangeError)
  const shape = 'Al4821'
  let index = 0
  const random = () => (ALPHABET.indexOf(shape[index++ % 6]) + 0.1) / 62
  expect(() => eventCodeCandidate(random)).toThrow('No event code could be drawn.')
  expect(() => codeCandidate('item', { random: () => 0 })).toThrow('No item code could be drawn.')
  for (let i = 0; i < 100; i++) {
    const value = secureRandom()
    expect(value).toBeGreaterThanOrEqual(0)
    expect(value).toBeLessThan(1)
  }
})

test('case variants are distinct syntactically valid accounts', () => {
  expect(accountCodeCaseVariants('Al4821').sort()).toEqual(['AL4821', 'Al4821', 'aL4821', 'al4821'])
})
