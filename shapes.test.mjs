import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import './register.mjs'
const id = await import('./src/directory.ts')
const { encodeScan, decodeScan } = await import('./src/util/scan.ts')

const seeded = (seed = 1) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let value = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296
}
const SHAPES = ['LLNNNN', 'LLNNLL', 'LLLLNN', 'LLLLLL', 'XXXXXX']
const STRUCTURED = SHAPES.slice(0, 4)
const SLOTS = { L: id.LETTERS, N: id.DIGITS, X: id.ALPHABET, O: id.CAPITALS, P: id.CAPITALS }
const randomString = random => Array.from({ length: 6 }, () => id.ALPHABET[Math.floor(random() * 62)]).join('')
const scripted = (picks, then) => { let at = 0; return () => at < picks.length ? picks[at++] : then() }
const pickOf = (chars, character) => (chars.indexOf(character) + 0.5) / chars.length
const forced = (code, kinds, then) => scripted([...code].map((character, at) => pickOf(SLOTS[kinds[at]], character)), then)
const hasBlockedWord = code => id.BLOCKED_CODE_WORDS.some(word => code.toLowerCase().includes(word))
const matching = code => SHAPES.filter(shape => id.CODE_PATTERN[shape].test(code))
const drawn = (shape, count, seed) => { const random = seeded(seed); return Array.from({ length: count }, () => id.codeCandidate(shape, { random })) }

describe('the five shapes partition the space', () => {
  test('every letter and digit layout falls in exactly one shape', () => {
    const seen = Object.fromEntries(SHAPES.map(shape => [shape, 0]))
    for (let mask = 0; mask < 64; mask++) {
      const code = Array.from({ length: 6 }, (_, at) => mask & (1 << (5 - at)) ? 'a' : '1').join('')
      const shapes = matching(code)
      assert.equal(shapes.length, 1, code)
      assert.equal(id.codeShape(code), shapes[0], code)
      seen[shapes[0]]++
    }
    assert.deepEqual(seen, { LLNNNN: 1, LLNNLL: 1, LLLLNN: 1, LLLLLL: 1, XXXXXX: 60 })
  })

  test('random six-character strings parse to exactly one shape', () => {
    const random = seeded(17), seen = new Set()
    for (let index = 0; index < 100000; index++) {
      const code = randomString(random)
      const shapes = matching(code)
      assert.equal(shapes.length, 1, code)
      assert.deepEqual(id.parseCode(code), { shape: shapes[0], id: code })
      seen.add(shapes[0])
    }
    assert.deepEqual([...seen].sort(), [...SHAPES].sort())
  })
})

describe('capacity', () => {
  test('the five capacities fill the space', () => {
    assert.equal(id.TOTAL_ID_CAPACITY, 62 ** 6)
    assert.equal(SHAPES.reduce((sum, shape) => sum + id.ID_CAPACITY[shape], 0), 62 ** 6)
    for (const shape of STRUCTURED) assert.equal(id.ID_CAPACITY[shape], [...shape].reduce((total, slot) => total * SLOTS[slot].length, 1), shape)
    for (const shape of SHAPES) assert.equal(id.patternCapacity(shape), id.ID_CAPACITY[shape], shape)
  })

  test('small patterns match a brute-force count', () => {
    const count = pattern => {
      const slots = [...pattern].map(slot => SLOTS[slot] ?? slot)
      const walk = (at, prefix) => at === 6 ? (!pattern.includes('X') || id.codeShape(prefix) === 'XXXXXX' ? 1 : 0) : [...slots[at]].reduce((total, character) => total + walk(at + 1, prefix + character), 0)
      return walk(0, '')
    }
    for (const pattern of ['abXX12', 'XXcdef', 'a1XXX2', 'XXX123', 'abNNXX', 'cdNNOP', 'coLLNN', 'ab12LL', 'ARNN1N']) assert.equal(id.patternCapacity(pattern), count(pattern), pattern)
    for (const pattern of ['abc', 'ab-123', 'abNNNNN', '']) assert.equal(id.patternCapacity(pattern), 0, pattern)
  })
})

describe('blocked words and digits', () => {
  test('a drawn code never holds a blocked word', () => {
    for (const [index, shape] of SHAPES.entries()) for (const code of drawn(shape, 20000, 31 + index)) assert.ok(!hasBlockedWord(code), code)
    const random = seeded(37)
    for (const pattern of ['coLLLL', 'XXXXXX', 'LLLLNN']) for (let index = 0; index < 5000; index++) assert.ok(!hasBlockedWord(id.mintCode(pattern, { random })), pattern)
  })

  test('a draw that lands on a blocked word is drawn again', () => {
    assert.notEqual(id.codeCandidate('LLLLLL', { random: forced('fuckaa', 'LLLLLL', seeded(41)) }), 'fuckaa')
    assert.notEqual(id.codeCandidate('XXXXXX', { random: forced('a1dead', 'XXXXXX', seeded(43)) }), 'a1dead')
  })

  test('blocked digits apply to LLLLNN only', () => {
    const tail = code => code.slice(4)
    assert.ok(drawn('LLLLNN', 20000, 47).every(code => !id.BLOCKED_CODE_DIGITS.includes(tail(code))))
    for (const [index, shape] of ['LLNNNN', 'XXXXXX'].entries()) assert.ok(drawn(shape, 20000, 53 + index).some(code => id.BLOCKED_CODE_DIGITS.includes(tail(code))), shape)
    assert.notEqual(id.codeCandidate('LLLLNN', { random: forced('abcd69', 'LLLLNN', seeded(59)) }), 'abcd69')
    assert.equal(id.codeCandidate('LLNNNN', { random: forced('ab6942', 'LLNNNN', seeded(61)) }), 'ab6942')
    assert.equal(id.codeCandidate('LLNNLL', { random: forced('ab69cd', 'LLNNLL', seeded(67)) }), 'ab69cd')
  })
})

describe('scan strips', () => {
  test('every shape round trips', () => {
    for (const [index, shape] of SHAPES.entries()) for (const code of drawn(shape, 2000, 71 + index)) {
      const bits = encodeScan(code)
      assert.equal(bits.length, 64, code)
      assert.equal(decodeScan(bits), code, code)
    }
  })

  test('every single-bit flip is rejected', () => {
    for (const [index, shape] of SHAPES.entries()) for (const code of drawn(shape, 200, 79 + index)) {
      const bits = encodeScan(code)
      for (let at = 0; at < 64; at++) assert.equal(decodeScan(bits.with(at, !bits[at])), null, `${code} bit ${at}`)
    }
  })
})
