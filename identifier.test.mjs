import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import './register.mjs'
const { mintCode, codeCandidate, backfillCodes, PoolFull, claimCode, patternSource, foldCode } = await import('./src/identifier.ts')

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

describe('claims', () => {
  test('an async taken gets the code and its folded key, and refused codes never come back', async () => {
    const random = seeded(29), refused = new Set(), calls = []
    const taken = async (code, key) => {
      calls.push([code, key])
      await new Promise(resolve => setImmediate(resolve))
      if (refused.size % 3 === 2) return false
      refused.add(code)
      return true
    }
    for (let round = 0; round < 200; round++) assert.ok(!refused.has(await claimCode('LLNNLL', { random, taken })))
    assert.ok(refused.size > 0)
    assert.ok(calls.every(([code, key]) => key === foldCode(code)))
  })

  test('a full pool ends in PoolFull after twenty asks', async () => {
    let calls = 0
    await assert.rejects(claimCode('coLLLL', { random: seeded(31), taken: async () => (calls++, true) }), error => error instanceof PoolFull && error.pattern === 'coLLLL')
    assert.equal(calls, 20)
  })

  test('reserved and at pass through', async () => {
    const taken = async () => false, random = seeded(37)
    const plain = await Promise.all(Array.from({ length: 5000 }, () => claimCode('XXXXXX', { random, reserved, taken })))
    assert.equal(reservedHits(plain), 0)
    assert.match(await claimCode('LLNNNN', { random, reserved, taken, at: { 0: 'a', 1: 'r' } }), /^ar[0-9]{4}$/)
  })

  test('a pattern source accepts every draw and nothing else', () => {
    assert.equal(patternSource('LLNNLL'), '[A-Za-z]{2}[0-9]{2}[A-Za-z]{2}')
    const refused = { LLNNLL: ['ab12c', 'ab123c', 'ab12cd7', '12abcd'], NNLLLL: ['ab12cd', '1abcde', '12abc1'], coLLLL: ['Coabcd', 'co12ab', 'coabc'], tcOPXX: ['tcAB12', 'tcABcd', 'tcaBx9', 'TCAB7x'] }
    const accepted = { LLNNLL: 'Il01Ol', NNLLLL: '01IlOo', coLLLL: 'coIlOo', tcOPXX: 'tcIO0l' }
    for (const pattern of Object.keys(refused)) {
      const whole = new RegExp(`^${patternSource(pattern)}$`), random = seeded(41)
      assert.equal(Array.from({ length: 20000 }, () => mintCode(pattern, { random })).filter(code => !whole.test(code)).length, 0)
      assert.ok(whole.test(accepted[pattern]))
      for (const value of refused[pattern]) assert.ok(!whole.test(value), `${pattern} ${value}`)
    }
    const mention = new RegExp(`(?:^|\\s)(${patternSource('tcOPXX')})(?![A-Za-z0-9])`)
    assert.equal('see tcAB7x today'.match(mention)?.[1], 'tcAB7x')
    assert.equal('see tcAB12 today'.match(mention), null)
    assert.throws(() => patternSource('LLNN-L'))
    assert.throws(() => patternSource('LLNNL'))
  })
})
