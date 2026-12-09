import { test } from 'node:test'
import assert from 'node:assert/strict'
import './register.mjs'
const { checkCharacter, checkedCode, parseCheckedCode, ALPHABET, CAPITALS } = await import('./src/directory.ts')

const examples = [
  ['AR', 'coAbCd', 1 * 10 + 2 * 27 + 3 * 38 + 4 * 50 + 5 * 10 + 6 * 37 + 7 * 12 + 8 * 39, 'coAbCd9'],
  ['AR', 'ab1234', 1 * 10 + 2 * 27 + 3 * 36 + 4 * 37 + 5 * 1 + 6 * 2 + 7 * 3 + 8 * 4, 'ab1234O'],
  ['AR', 'Qx07pk', 1 * 10 + 2 * 27 + 3 * 26 + 4 * 59 + 5 * 0 + 6 * 7 + 7 * 51 + 8 * 46, 'Qx07pkl'],
  ['SH', 'ruMbaz', 1 * 28 + 2 * 17 + 3 * 53 + 4 * 56 + 5 * 22 + 6 * 37 + 7 * 36 + 8 * 61, 'ruMbazr'],
  ['SH', 'zz9Az0', 1 * 28 + 2 * 17 + 3 * 61 + 4 * 61 + 5 * 9 + 6 * 10 + 7 * 61 + 8 * 0, 'zz9Az0j'],
  ['SH', '000000', 1 * 28 + 2 * 17, '0000001'],
]
const isZeroZ = (a, b) => [a, b].sort().join('') === '0z'
const symbols = position => position < 2 ? CAPITALS : ALPHABET
const passes = (namespace, written) => parseCheckedCode(namespace, written) !== null

test('fixed examples follow the definition', () => {
  for (const [namespace, code, sum, written] of examples) {
    assert.equal(written.at(-1), ALPHABET[sum % 61])
    assert.equal(checkCharacter(namespace, code), written.at(-1))
    assert.equal(checkedCode(namespace, code), written)
    assert.equal(parseCheckedCode(namespace, written), code)
  }
})

test('the check character is never z', () => {
  for (const [namespace, code] of examples) for (const symbol of ALPHABET) assert.notEqual(checkCharacter(namespace, code.slice(0, 5) + symbol), 'z')
})

test('every single wrong character is caught except 0 for z', () => {
  for (let position = 0; position < 8; position++) for (const a of symbols(position)) for (const b of symbols(position)) if (a !== b) {
    const text = 'ARcoAbCd'.slice(0, position) + a + 'ARcoAbCd'.slice(position + 1)
    const [namespace, code] = [text.slice(0, 2), text.slice(2)]
    const typo = [...text]; typo[position] = b
    const [typoNamespace, typoCode] = [typo.slice(0, 2).join(''), typo.slice(2).join('')]
    assert.equal(checkCharacter(namespace, code) === checkCharacter(typoNamespace, typoCode), isZeroZ(a, b), `${text} ${typo.join('')}`)
  }
  for (const symbol of ALPHABET.slice(0, 61)) assert.ok(!passes('AR', 'coAbCd' + symbol) || symbol === '9')
  assert.ok(!passes('AR', 'coAbCdz'))
})

test('every swap of neighbours is caught except 0 and z', () => {
  for (let position = 0; position < 6; position++) for (const a of ALPHABET) for (const b of ALPHABET) {
    const written = [...checkedCode('AR', ('coAbCd'.slice(0, position) + a + b + 'coAbCd').slice(0, 6))]
    const [left, right] = [written[position], written[position + 1]]
    if (left === right) continue
    ;[written[position], written[position + 1]] = [right, left]
    assert.equal(passes('AR', written.join('')), position < 5 && isZeroZ(left, right), written.join(''))
  }
  for (const a of CAPITALS) for (const b of CAPITALS) if (a !== b) assert.notEqual(checkCharacter(a + b, 'coAbCd'), checkCharacter(b + a, 'coAbCd'))
})

test('0 and z stay the one pair a check cannot tell apart', () => {
  assert.equal(checkCharacter('AR', 'co0bCd'), checkCharacter('AR', 'cozbCd'))
  assert.equal(checkCharacter('AR', 'co0zCd'), checkCharacter('AR', 'coz0Cd'))
  assert.equal(checkedCode('AR', 'coAb3z'), 'coAb3z0')
  assert.ok(!passes('AR', 'coAb30z'))
})

test('codes pasted under another namespace rarely pass', () => {
  let passed = 0, total = 0
  for (const a of CAPITALS) for (const b of CAPITALS) for (const c of CAPITALS) for (const d of CAPITALS) if (a + b !== c + d) {
    total++
    if (passes(c + d, checkedCode(a + b, 'coAbCd'))) passed++
  }
  assert.equal(`${passed}/${total}`, '7064/456300')
})

test('bad input is rejected like the other helpers', () => {
  for (const namespace of ['ar', 'A', 'ARS', 'A1']) {
    assert.throws(() => checkCharacter(namespace, 'coAbCd'), /not two capitals/)
    assert.throws(() => checkedCode(namespace, 'coAbCd'), /not two capitals/)
    assert.throws(() => parseCheckedCode(namespace, 'coAbCd9'), /not two capitals/)
  }
  for (const code of ['coAbC', 'coAbCd9', 'co-bCd', '']) {
    assert.throws(() => checkCharacter('AR', code), /is not an ID-1 ID/)
    assert.throws(() => checkedCode('AR', code), /is not an ID-1 ID/)
  }
  for (const text of ['coAbCd', 'coAbCd99', 'co-bCd9', ' coAbCd9', 'AR coAbCd9', '']) assert.equal(parseCheckedCode('AR', text), null)
})
