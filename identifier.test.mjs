import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import './register.mjs'
const { mintCode, codeCandidate, backfillCodes, PoolFull } = await import('./src/identifier.ts')

const seeded = (seed = 1) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let value = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296
}
const reserved = ['coLLLL', 'isLLLL', 'arNNNN', 'shXXXX', 'tcOPXX']
const pairs = new Set(reserved.map(entry => entry.slice(0, 2)))
const reservedHits = codes => codes.filter(code => pairs.has(code.slice(0, 2))).length

describe('pools', () => {
  test('plain draws never begin with a reserved pair', () => {
    for (const pattern of ['XXXXXX', 'LLLLLL']) {
      const random = seeded(7)
      const plain = Array.from({ length: 20000 }, () => mintCode(pattern, { random }))
      const kept = Array.from({ length: 20000 }, () => mintCode(pattern, { random, reserved }))
      const candidates = Array.from({ length: 20000 }, () => codeCandidate(pattern, { random, reserved: ['co', 'is', 'ar', 'sh', 'tc'] }))
      assert.ok(reservedHits(plain) > 0)
      assert.equal(reservedHits(kept), 0)
      assert.equal(reservedHits(candidates), 0)
    }
  })

  test('a taxonomy still mints its own reserved pair', () => {
    assert.match(mintCode('coLLLL', { random: seeded(3), reserved }), /^co[A-Za-z]{4}$/)
    assert.match(mintCode('LLNNNN', { random: seeded(3), reserved, at: { 0: 'a', 1: 'r' } }), /^ar[0-9]{4}$/)
    assert.match(codeCandidate('LLLLLL', { letters: 'co', random: seeded(3), reserved }), /^co[A-Za-z]{4}$/)
  })

  test('a full pool throws PoolFull', () => {
    const taken = new Set(), random = seeded(5)
    const error = (() => { try { for (;;) taken.add(mintCode('agNNNN', { random, taken: code => taken.has(code) })) } catch (error) { return error } })()
    assert.ok(error instanceof PoolFull)
    assert.equal(error.pattern, 'agNNNN')
    assert.ok(taken.size > 9900)
    assert.throws(() => codeCandidate('LLNNNN', { random: () => 0, reserved: ['AA'] }), PoolFull)
  })

  test('backfillCodes honours reserved', () => {
    const rows = Array.from({ length: 2000 }, (_, index) => index)
    const codes = backfillCodes(rows, 'XXXXXX', { random: seeded(11), reserved }).map(([, code]) => code)
    assert.equal(new Set(codes).size, rows.length)
    assert.equal(reservedHits(codes), 0)
  })
})

describe('draws', () => {
  const alike = { L: /[IlO]/, X: /[IlO01]/ }
  const drawnSlots = (pattern, code, slot) => [...pattern].map((symbol, index) => symbol === slot ? code[index] : '').join('')

  test('drawn slots avoid look-alikes', () => {
    for (const pattern of ['LLLLLL', 'XXXXXX', 'LLNNLL', 'coLLLL']) {
      const random = seeded(13)
      const codes = [...Array.from({ length: 20000 }, () => mintCode(pattern, { random })), ...(pattern.startsWith('co') ? [] : Array.from({ length: 20000 }, () => codeCandidate(pattern, { random })))]
      for (const slot of ['L', 'X']) assert.equal(codes.filter(code => alike[slot].test(drawnSlots(pattern, code, slot))).length, 0)
    }
    const candidates = Array.from({ length: 20000 }, () => codeCandidate('LLLLLL', { letters: 'co', random: seeded(17) }))
    assert.equal(candidates.filter(code => /[IlO]/.test(code.slice(2))).length, 0)
  })

  test('digit slots still draw 0 and 1', () => {
    const random = seeded(19)
    const digits = Array.from({ length: 20000 }, () => drawnSlots('LLNNLL', mintCode('LLNNLL', { random }), 'N')).join('')
    assert.match(digits, /0/)
    assert.match(digits, /1/)
  })

  test('chosen characters pass through', () => {
    assert.match(mintCode('LLNNNN', { random: seeded(23), at: { 0: 'I', 1: 'l' } }), /^Il[0-9]{4}$/)
    assert.match(codeCandidate('LLLLLL', { letters: 'Il', random: seeded(23) }), /^Il[A-Za-z]{4}$/)
    assert.match(codeCandidate('XXXXXX', { letters: 'Ol', random: seeded(23) }), /^Ol[A-Za-z0-9]{4}$/)
  })
})
